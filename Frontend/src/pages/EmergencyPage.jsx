import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';

const HOLD_MS = 3000;
const STOP_COOLDOWN_MS = 600;

function createAlarm(context) {
  const master = context.createGain();
  master.gain.value = 0.0001;
  master.connect(context.destination);

  const oscillatorA = context.createOscillator();
  const oscillatorB = context.createOscillator();
  const gainA = context.createGain();
  const gainB = context.createGain();

  oscillatorA.type = 'sawtooth';
  oscillatorB.type = 'square';
  oscillatorA.frequency.value = 740;
  oscillatorB.frequency.value = 990;
  gainA.gain.value = 0.34;
  gainB.gain.value = 0.16;

  oscillatorA.connect(gainA);
  oscillatorB.connect(gainB);
  gainA.connect(master);
  gainB.connect(master);

  oscillatorA.start();
  oscillatorB.start();

  const setPattern = (high) => {
    const now = context.currentTime;
    const freqA = high ? 920 : 620;
    const freqB = high ? 1240 : 820;
    oscillatorA.frequency.setTargetAtTime(freqA, now, 0.015);
    oscillatorB.frequency.setTargetAtTime(freqB, now, 0.015);
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0.55, now, 0.01);
    master.gain.setTargetAtTime(0.18, now + 0.18, 0.03);
  };

  setPattern(false);
  let high = false;
  const timer = window.setInterval(() => {
    high = !high;
    setPattern(high);
  }, 420);

  return { context, oscillators: [oscillatorA, oscillatorB], timer, master };
}

function closeAudioContext(context) {
  if (!context) return;
  try {
    if (context.state !== 'closed') context.close();
  } catch {
    /* ignore */
  }
}

function resumeAudioContext(context) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Audio resume timed out')), 2000);
    context.resume().then(
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export function EmergencyPage({ go, onExit }) {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [alarmActive, setAlarmActive] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const holdFrame = useRef(null);
  const holdStart = useRef(0);
  const lastPercent = useRef(-1);
  const activePointer = useRef(null);
  const alarmRef = useRef(null);
  const audioContextRef = useRef(null);
  const mountedRef = useRef(true);
  const startRequestRef = useRef(0);
  const cooldownUntilRef = useRef(0);

  const closeAudio = useCallback(() => {
    const context = audioContextRef.current;
    audioContextRef.current = null;
    closeAudioContext(context);
  }, []);

  const stopAlarm = useCallback(() => {
    startRequestRef.current += 1;
    const alarm = alarmRef.current;
    alarmRef.current = null;

    if (alarm) {
      try {
        window.clearInterval(alarm.timer);
        alarm.oscillators.forEach((oscillator) => {
          try {
            oscillator.stop();
          } catch {
            /* already stopped */
          }
        });
        const now = alarm.context.currentTime;
        alarm.master.gain.cancelScheduledValues(now);
        alarm.master.gain.setTargetAtTime(0, now, 0.01);
      } catch {
        /* ignore */
      }
    }

    closeAudio();
    cooldownUntilRef.current = performance.now() + STOP_COOLDOWN_MS;

    if (mountedRef.current) {
      setAlarmActive(false);
      if (alarm) setAnnouncement(t('emergency.alarmStoppedAnnouncement'));
    }
  }, [closeAudio, t]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      startRequestRef.current += 1;
      window.cancelAnimationFrame(holdFrame.current);
      const alarm = alarmRef.current;
      alarmRef.current = null;
      if (alarm) {
        try {
          window.clearInterval(alarm.timer);
          alarm.oscillators.forEach((oscillator) => {
            try {
              oscillator.stop();
            } catch {
              /* ignore */
            }
          });
        } catch {
          /* ignore */
        }
      }
      closeAudioContext(audioContextRef.current);
      audioContextRef.current = null;
    };
  }, []);

  const announce = useCallback((message) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      if (mountedRef.current) setAnnouncement(message);
    });
  }, []);

  const prepareAudio = useCallback(() => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('AudioContext unavailable');

      let context = audioContextRef.current;
      if (!context || context.state === 'closed') {
        context = new AudioContextClass();
        audioContextRef.current = context;
      }
      if (context.state === 'suspended') {
        context.resume().catch(() => {
          /* startAlarm will report if sound still cannot play */
        });
      }
      return context;
    } catch {
      return null;
    }
  }, []);

  const startAlarm = useCallback(async () => {
    if (alarmRef.current) return;
    const requestId = startRequestRef.current + 1;
    startRequestRef.current = requestId;
    setAudioError('');

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('AudioContext unavailable');

      let context = audioContextRef.current;
      if (!context || context.state === 'closed') {
        context = new AudioContextClass();
        audioContextRef.current = context;
      }
      if (context.state === 'suspended') {
        await resumeAudioContext(context);
      }
      if (context.state !== 'running') throw new Error('Audio not running');

      if (requestId !== startRequestRef.current || !mountedRef.current || alarmRef.current) return;

      const alarm = createAlarm(context);
      alarmRef.current = alarm;
      setAlarmActive(true);
      announce(t('emergency.alarmActivatedAnnouncement'));
    } catch {
      if (requestId !== startRequestRef.current) return;
      closeAudio();
      if (mountedRef.current) {
        setAudioError(t('emergency.audioBlocked'));
        announce(t('emergency.audioBlocked'));
      }
    }
  }, [announce, closeAudio, t]);

  const cancelHold = useCallback(
    (pointerId) => {
      if (pointerId !== undefined && activePointer.current !== pointerId) return;
      if (holdFrame.current !== null) {
        window.cancelAnimationFrame(holdFrame.current);
        holdFrame.current = null;
      }
      if (activePointer.current !== null) {
        activePointer.current = null;
        setHolding(false);
        setProgress(0);
        lastPercent.current = -1;
        if (!alarmRef.current) {
          closeAudio();
          announce(t('emergency.holdCancelled'));
        }
      }
    },
    [announce, closeAudio, t]
  );

  const finishHold = useCallback(() => {
    window.cancelAnimationFrame(holdFrame.current);
    holdFrame.current = null;
    activePointer.current = null;
    setHolding(false);
    setProgress(0);
    lastPercent.current = -1;
    void startAlarm();
  }, [startAlarm]);

  const beginHold = useCallback(
    (pointerId) => {
      if (alarmRef.current || holding || holdFrame.current !== null) return;
      if (performance.now() < cooldownUntilRef.current) return;

      if (!prepareAudio()) {
        const message = t('emergency.audioBlocked');
        setAudioError(message);
        announce(message);
        return;
      }

      activePointer.current = pointerId;
      holdStart.current = performance.now();
      lastPercent.current = -1;
      setHolding(true);
      setAudioError('');
      setProgress(0);
      announce(t('emergency.holdStarted'));

      const tick = () => {
        if (activePointer.current !== pointerId) {
          holdFrame.current = null;
          return;
        }
        const elapsed = performance.now() - holdStart.current;
        const next = Math.min(1, elapsed / HOLD_MS);
        const percent = Math.round(next * 100);
        if (percent !== lastPercent.current) {
          lastPercent.current = percent;
          setProgress(next);
        }
        if (next >= 1) {
          finishHold();
          return;
        }
        holdFrame.current = window.requestAnimationFrame(tick);
      };

      holdFrame.current = window.requestAnimationFrame(tick);
    },
    [announce, finishHold, holding, prepareAudio, t]
  );

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (alarmRef.current || holding) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* ignore */
    }
    beginHold(event.pointerId);
  };

  const handlePointerEnd = (event) => {
    if (activePointer.current !== event.pointerId) return;
    event.preventDefault();
    cancelHold(event.pointerId);
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* ignore */
    }
  };

  const handlePointerMove = (event) => {
    if (activePointer.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const margin = 10;
    if (
      event.clientX < rect.left - margin ||
      event.clientX > rect.right + margin ||
      event.clientY < rect.top - margin ||
      event.clientY > rect.bottom + margin
    ) {
      handlePointerEnd(event);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat || alarmRef.current || holding) return;
    beginHold('keyboard');
  };

  const handleKeyUp = (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (activePointer.current !== 'keyboard') return;
    event.preventDefault();
    cancelHold('keyboard');
  };

  const secondsLeft = Math.max(1, Math.ceil((1 - progress) * 3));
  const progressPercent = Math.round(progress * 100);

  return (
    <SafeScreen
      title={t('emergency.title')}
      subtitle={t('emergency.localIntro')}
      onBack={() => {
        stopAlarm();
        go('safe');
      }}
      onExit={() => {
        stopAlarm();
        onExit();
      }}
    >
      <div className="form-stack">
        <p className="demo-disclaimer" role="note">
          <Icon name="alert" size={18} />
          <span>{t('emergency.localOnlyTitle')}</span>
        </p>

        <section aria-labelledby="emergency-local-what">
          <h2 id="emergency-local-what" className="section-title">
            {t('emergency.localWhat')}
          </h2>
          <ul className="point-list">
            <li>{t('emergency.localPoint1')}</li>
            <li>{t('emergency.localPoint2')}</li>
            <li>{t('emergency.localPoint3')}</li>
          </ul>
        </section>

        <div className="item">
          <small>{t('emergency.howToUse')}</small>
          <p>{t('emergency.holdInstruction')}</p>
        </div>

        <div className="alarm-panel" aria-labelledby="alarm-control-label">
          <p id="alarm-control-label" className="p-lab">
            {t('emergency.alarmControl')}
          </p>

          <button
            type="button"
            className={'hold alarm-hold' + (holding ? ' holding' : '') + (alarmActive ? ' active' : '')}
            aria-label={t('emergency.holdAria')}
            aria-describedby="alarm-hold-help"
            aria-disabled={alarmActive ? 'true' : undefined}
            disabled={alarmActive}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerEnd}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={(event) => cancelHold(event.pointerId)}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={() => cancelHold('keyboard')}
            onContextMenu={(event) => event.preventDefault()}
          >
            <i style={{ width: `${progressPercent}%` }} aria-hidden="true" />
            <b>
              {alarmActive
                ? t('emergency.alarmActive')
                : holding
                  ? t('emergency.holdingSeconds', { seconds: secondsLeft })
                  : t('emergency.holdFor3')}
            </b>
          </button>

          <div className="bar2" aria-hidden="true">
            <i style={{ width: `${progressPercent}%` }} />
          </div>
          <p id="alarm-hold-help" className="p-note small">
            {t('emergency.holdHint')}
          </p>

          <p className="alarm-countdown" role="status" aria-live="polite">
            {alarmActive
              ? t('emergency.alarmActiveStatus')
              : holding
                ? t('emergency.countdownStatus', { seconds: secondsLeft })
                : t('emergency.readyStatus')}
          </p>
        </div>

        <div className="sr-only" aria-live="assertive" aria-atomic="true">
          {announcement}
        </div>

        {audioError ? (
          <p className="inline-alert error" role="alert">
            {audioError}
          </p>
        ) : null}

        {alarmActive ? (
          <div className="item alarm-active-card" role="status">
            <strong>{t('emergency.alarmActive')}</strong>
            <p>{t('emergency.alarmActiveDetail')}</p>
          </div>
        ) : null}

        <button
          type="button"
          className="p-btn red alarm-stop-btn"
          onClick={stopAlarm}
          disabled={!alarmActive}
          aria-label={t('emergency.stopAlarmAria')}
        >
          <Icon name="x" size={18} />
          {t('emergency.stopAlarm')}
        </button>

        <p className="p-note small">{t('emergency.deviceOnlyNote')}</p>
      </div>
    </SafeScreen>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { Icon } from '../components/Icon.jsx';
import { loadPins, verifyPin } from '../services/crypto.js';

export function LockPage({ onRealPin, onDuress, onCancel }) {
  const { t } = useLanguage();
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const [shake, setShake] = useState(false);
  const attempts = useRef(0);
  const headingRef = useRef(null);
  const checkTimer = useRef(null);

  useEffect(() => {
    loadPins().catch(() => setMessage(t('lock.incorrect')));
    headingRef.current?.focus();
    return () => clearTimeout(checkTimer.current);
  }, [t]);

  const checkPin = useCallback(
    async (entered) => {
      setChecking(true);
      setMessage('');
      try {
        const pins = await loadPins();
        if (await verifyPin(entered, pins.real)) {
          onRealPin(entered);
          return;
        }
        if (await verifyPin(entered, pins.duress)) {
          onDuress();
          return;
        }
      } catch {
        /* fall through to the normal error */
      }
      attempts.current += 1;
      setPin('');
      setChecking(false);
      if (attempts.current >= 3) {
        onCancel();
        return;
      }
      setMessage(t('lock.incorrect'));
      setShake(true);
      window.setTimeout(() => setShake(false), 380);
    },
    [onCancel, onDuress, onRealPin, t]
  );

  const pressKey = useCallback(
    (key) => {
      if (checking) return;
      if (key === 'cancel') {
        onCancel();
        return;
      }
      if (key === 'del') {
        setPin(pin.slice(0, -1));
        setMessage('');
        return;
      }
      if (pin.length >= 4) return;
      const next = pin + key;
      setPin(next);
      setMessage('');
      if (next.length === 4) {
        setChecking(true);
        clearTimeout(checkTimer.current);
        checkTimer.current = setTimeout(() => checkPin(next), 140);
      }
    },
    [checkPin, checking, onCancel, pin]
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        pressKey(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        pressKey('del');
      } else if (event.key === 'Escape') {
        event.preventDefault();
        pressKey('cancel');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [pressKey]);

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <section className="screen active lock" aria-label={t('lock.title')}>
      <div className="lock-top">
        <Icon name="flower" size={46} />
        <h1 ref={headingRef} tabIndex={-1}>
          {t('lock.title')}
        </h1>
        <p>{t('lock.subtitle')}</p>
      </div>

      <div className={'dots' + (shake ? ' shake' : '')} aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <i key={index} className={index < pin.length ? 'on' : ''} />
        ))}
      </div>
      <p id="lock-msg" role="status" aria-live="polite">
        {checking ? t('lock.checking') : message}
      </p>

      <div className="pad" role="group" aria-label={t('a11y.pinKeypad')}>
        {digits.map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => pressKey(digit)}
            aria-label={t('lock.digit', { digit })}
            disabled={checking}
          >
            {digit}
          </button>
        ))}
        <button type="button" className="txt" onClick={() => pressKey('cancel')}>
          {t('lock.cancel')}
        </button>
        <button
          type="button"
          onClick={() => pressKey('0')}
          aria-label={t('lock.digit', { digit: '0' })}
          disabled={checking}
        >
          0
        </button>
        <button type="button" className="txt" onClick={() => pressKey('del')} aria-label={t('lock.delete')}>
          <Icon name="back" size={26} />
        </button>
      </div>
    </section>
  );
}

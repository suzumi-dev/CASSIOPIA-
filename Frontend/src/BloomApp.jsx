import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from './context/LanguageContext.jsx';
import { IconSprite } from './components/Icon.jsx';
import { BloomOverlay } from './components/BloomOverlay.jsx';
import { DemoPanel } from './components/DemoPanel.jsx';
import { Toast } from './components/Toast.jsx';
import { TrackerPage } from './pages/TrackerPage.jsx';
import { LockPage } from './pages/LockPage.jsx';
import { DecoyJournalPage } from './pages/DecoyJournalPage.jsx';
import { SafeSpacePage } from './pages/SafeSpacePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { GuidePage } from './pages/GuidePage.jsx';
import { VaultPage } from './pages/VaultPage.jsx';
import { CasePage } from './pages/CasePage.jsx';
import { TimerPage } from './pages/TimerPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { EmergencyPage } from './pages/EmergencyPage.jsx';
import { FindHelpPage } from './pages/FindHelpPage.jsx';
import { AccessPage } from './pages/AccessPage.jsx';
import { clearDemoData, LS_KEYS, readLS, writeLS } from './services/storage.js';

const IDLE_MS = 120000;
const SAFE_SCREENS = new Set([
  'safe',
  'settings',
  'guide',
  'vault',
  'case',
  'timer',
  'contact',
  'emergency',
  'find',
  'access',
]);

export function BloomApp() {
  const { t } = useLanguage();
  const [screen, setScreen] = useState('tracker');
  const [bloomPin, setBloomPin] = useState(null);
  const [blooming, setBlooming] = useState(false);
  const [toast, setToast] = useState('');
  const [demoHidden, setDemoHidden] = useState(() => readLS(LS_KEYS.demoPanel, false) === true);

  const screenRef = useRef('tracker');
  const idleTimer = useRef(null);
  const toastTimer = useRef(null);
  const bloomTimer = useRef(null);
  const lastEsc = useRef(0);
  const mainRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const quickExit = useCallback(() => {
    window.clearTimeout(idleTimer.current);
    window.clearTimeout(bloomTimer.current);
    window.clearTimeout(toastTimer.current);
    setBlooming(false);
    setBloomPin(null);
    setToast('');
    setScreen('tracker');
  }, []);

  const resetIdle = useCallback(() => {
    window.clearTimeout(idleTimer.current);
    if (SAFE_SCREENS.has(screenRef.current)) {
      idleTimer.current = window.setTimeout(quickExit, IDLE_MS);
    }
  }, [quickExit]);

  const go = useCallback((next) => {
    setToast('');
    setScreen(next);
  }, []);

  const openLock = useCallback(() => {
    setScreen('lock');
  }, []);

  const startBloom = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduce ? 500 : 2300;
    setBlooming(true);
    window.clearTimeout(bloomTimer.current);
    bloomTimer.current = window.setTimeout(() => {
      setBlooming(false);
      setScreen('safe');
    }, delay);
  }, []);

  const handleRealPin = useCallback(
    (pin) => {
      setBloomPin(pin);
      startBloom();
    },
    [startBloom]
  );

  const handleDuress = useCallback(() => {
    setBloomPin(null);
    setScreen('journal');
  }, []);

  const handleCancel = useCallback(() => {
    setBloomPin(null);
    setScreen('tracker');
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    if (SAFE_SCREENS.has(screen)) resetIdle();
    else window.clearTimeout(idleTimer.current);
    if (screen !== 'lock' && screen !== 'journal') {
      mainRef.current?.focus({ preventScroll: true });
    }
    document.title = t('app.name') + ' – ' + t('app.tagline');
  }, [screen, resetIdle, t]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (SAFE_SCREENS.has(screenRef.current)) {
          const now = Date.now();
          if (now - lastEsc.current < 700) quickExit();
          lastEsc.current = now;
        }
        return;
      }
      if (SAFE_SCREENS.has(screenRef.current)) resetIdle();
    };
    const onActivity = () => {
      if (SAFE_SCREENS.has(screenRef.current)) resetIdle();
    };
    const onVisibility = () => {
      if (document.hidden && screenRef.current !== 'tracker') quickExit();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onActivity, { passive: true });
    document.addEventListener('touchstart', onActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onActivity);
      document.removeEventListener('touchstart', onActivity);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(bloomTimer.current);
    };
  }, [quickExit, resetIdle]);

  const hideDemo = () => {
    setDemoHidden(true);
    writeLS(LS_KEYS.demoPanel, true);
  };

  const showDemo = () => {
    setDemoHidden(false);
    writeLS(LS_KEYS.demoPanel, false);
  };

  const resetDemo = async () => {
    if (!window.confirm(t('demo.resetConfirm'))) return;
    await clearDemoData();
    window.location.hash = '#/';
    window.location.reload();
  };

  const screenProps = { go, onExit: quickExit, onToast: showToast };

  let content = null;
  switch (screen) {
    case 'lock':
      content = <LockPage onRealPin={handleRealPin} onDuress={handleDuress} onCancel={handleCancel} />;
      break;
    case 'journal':
      content = <DecoyJournalPage onLock={quickExit} />;
      break;
    case 'safe':
      content = <SafeSpacePage go={go} onExit={quickExit} />;
      break;
    case 'settings':
      content = <SettingsPage {...screenProps} />;
      break;
    case 'guide':
      content = <GuidePage {...screenProps} />;
      break;
    case 'vault':
      content = <VaultPage {...screenProps} bloomPin={bloomPin} />;
      break;
    case 'case':
      content = <CasePage {...screenProps} bloomPin={bloomPin} />;
      break;
    case 'timer':
      content = <TimerPage {...screenProps} />;
      break;
    case 'contact':
      content = <ContactPage {...screenProps} />;
      break;
    case 'emergency':
      content = <EmergencyPage {...screenProps} />;
      break;
    case 'find':
      content = <FindHelpPage {...screenProps} />;
      break;
    case 'access':
      content = <AccessPage {...screenProps} />;
      break;
    default:
      content = <TrackerPage onUnlock={openLock} onToast={showToast} />;
  }

  return (
    <div className="stage">
      <DemoPanel hidden={demoHidden} onHide={hideDemo} onShow={showDemo} onReset={resetDemo} />
      <div className="phone">
        <IconSprite />
        <main id="bloom-main" className="screen-host" tabIndex={-1} ref={mainRef}>
          {content}
        </main>
        {blooming ? <BloomOverlay label={t('safe.title')} /> : null}
        <Toast message={toast} />
      </div>
    </div>
  );
}

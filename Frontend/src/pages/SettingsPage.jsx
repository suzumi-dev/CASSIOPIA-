import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';
import { useInstallPrompt } from '../hooks/useInstallPrompt.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { savePins } from '../services/crypto.js';
import { clearDemoData } from '../services/storage.js';
import { Icon } from '../components/Icon.jsx';

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 4);
}

export function SettingsPage({ go, onExit, onToast }) {
  const { t } = useLanguage();
  const { largerText, toggleLargerText } = useAccessibility();
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const online = useOnlineStatus();
  const [realPin, setRealPin] = useState('');
  const [duressPin, setDuressPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const offlineReady =
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller);

  const handleSavePins = async (event) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(realPin) || !/^\d{4}$/.test(duressPin)) {
      onToast(t('settings.pinError'));
      return;
    }
    if (realPin === duressPin) {
      onToast(t('settings.pinDifferent'));
      return;
    }
    setSaving(true);
    try {
      await savePins(realPin, duressPin);
      setRealPin('');
      setDuressPin('');
      onToast(t('settings.pinsSaved'));
    } catch {
      onToast(t('settings.pinError'));
    } finally {
      setSaving(false);
    }
  };

  const handleInstall = async () => {
    const accepted = await promptInstall();
    if (!accepted) onToast(t('a11y.installHint'));
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await clearDemoData();
    window.location.hash = '#/';
    window.location.reload();
  };

  return (
    <SafeScreen
      title={t('settings.title')}
      onBack={() => go('safe')}
      onExit={onExit}
    >
      <p className="p-note">{t('settings.securityNote')}</p>

      <section className="panel" aria-labelledby="settings-pins">
        <h2 id="settings-pins">{t('settings.pin')}</h2>
        <form className="form-stack" onSubmit={handleSavePins}>
          <label className="p-lab" htmlFor="new-real">
            {t('settings.pin')}
            <small>{t('settings.pinHelp')}</small>
          </label>
          <input
            id="new-real"
            className="p-in pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            value={realPin}
            onChange={(event) => setRealPin(onlyDigits(event.target.value))}
            placeholder="••••"
          />

          <label className="p-lab" htmlFor="new-duress">
            {t('settings.duress')}
            <small>{t('settings.duressHelp')}</small>
          </label>
          <input
            id="new-duress"
            className="p-in pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={4}
            value={duressPin}
            onChange={(event) => setDuressPin(onlyDigits(event.target.value))}
            placeholder="••••"
          />

          <button type="submit" className="p-btn" disabled={saving}>
            {saving ? t('common.loading') : t('settings.savePins')}
          </button>
        </form>
      </section>

      <section className="panel" aria-labelledby="settings-access">
        <h2 id="settings-access">{t('settings.accessibility')}</h2>
        <div className="row-between">
          <div>
            <strong>{t('settings.textSize')}</strong>
            <small>{t('settings.largerTextHelp')}</small>
          </div>
          <button
            type="button"
            className={'toggle' + (largerText ? ' on' : '')}
            onClick={toggleLargerText}
            aria-pressed={largerText}
          >
            <span aria-hidden="true">{largerText ? 'Aa+' : 'Aa'}</span>
            {largerText ? t('common.yes') : t('common.no')}
          </button>
        </div>

        <div className="row-between">
          <div>
            <strong>{t('settings.install')}</strong>
            <small>
              {installed
                ? t('a11y.installed')
                : canInstall
                  ? t('settings.installReady')
                  : t('settings.installUnavailable')}
            </small>
          </div>
          {canInstall ? (
            <button type="button" className="p-btn alt" onClick={handleInstall}>
              <Icon name="download" size={18} />
              {t('a11y.install')}
            </button>
          ) : null}
        </div>

        <div className="row-between">
          <div>
            <strong>{t('settings.offlineStatus')}</strong>
            <small>
              {!online
                ? t('settings.offlineNow')
                : offlineReady
                  ? t('settings.offlineReady')
                  : t('settings.offlineNotReady')}
            </small>
          </div>
          <span className={'status-dot' + (offlineReady ? ' on' : '')} aria-hidden="true" />
        </div>

        <button type="button" className="p-btn alt full" onClick={() => go('access')}>
          <Icon name="phone" size={18} />
          {t('settings.access')}
        </button>
      </section>

      <section className="panel danger-panel" aria-labelledby="settings-demo">
        <h2 id="settings-demo">{t('settings.demoData')}</h2>
        <p>{t('settings.resetHelp')}</p>
        <button type="button" className="p-btn red" onClick={handleReset}>
          {confirmReset ? t('settings.resetConfirm') : t('settings.reset')}
        </button>
        {confirmReset ? (
          <button type="button" className="p-btn alt" onClick={() => setConfirmReset(false)}>
            {t('common.cancel')}
          </button>
        ) : null}
      </section>
    </SafeScreen>
  );
}

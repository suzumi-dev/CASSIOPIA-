import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';
import { randomAnonymousCode } from '../services/crypto.js';
import { getSampleServiceCopy } from '../services/services.js';

function localInputValue(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    'T' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}

function WindowBar({ label, total, elapsed, t }) {
  const left = total - elapsed;
  const passed = left <= 0;
  const percent = Math.max(0, Math.min(100, (left / total) * 100));
  const totalMinutes = Math.max(0, Math.ceil(left * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <div className={'timer-block' + (passed ? ' passed' : '')}>
      <div className="row-between">
        <b>{label}</b>
        <span className={'pill' + (passed ? ' no' : '')}>
          {passed ? t('timer.passed') : t('find.open')}
        </span>
      </div>
      <div className="bar2" aria-hidden="true">
        <i style={{ width: percent + '%' }} />
      </div>
      <p className="timer-left" role="status">
        {passed ? t('timer.passed') : t('timer.left', { hours, minutes })}
      </p>
    </div>
  );
}

export function TimerPage({ go, onExit }) {
  const { t } = useLanguage();
  const [when, setWhen] = useState(() => localInputValue(new Date()));
  const [now, setNow] = useState(() => Date.now());
  const [code, setCode] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const started = new Date(when);
  const elapsedHours = Number.isNaN(started.getTime()) ? null : (now - started.getTime()) / 3600000;
  const valid = elapsedHours !== null && elapsedHours >= 0;

  const centers = getSampleServiceCopy(t).filter((service) => service.category === 'health');

  return (
    <SafeScreen title={t('timer.title')} subtitle={t('timer.intro')} onBack={() => go('safe')} onExit={onExit}>
      <label className="p-lab" htmlFor="timer-when">
        {t('timer.when')}
      </label>
      <input
        id="timer-when"
        className="p-in"
        type="datetime-local"
        value={when}
        max={localInputValue(new Date())}
        onChange={(event) => setWhen(event.target.value)}
      />

      {valid ? (
        <div className="timer-windows">
          <WindowBar label={t('timer.hiv')} total={72} elapsed={elapsedHours} t={t} />
          <WindowBar label={t('timer.ec')} total={120} elapsed={elapsedHours} t={t} />
        </div>
      ) : null}

      <section aria-labelledby="timer-centers">
        <h2 id="timer-centers" className="section-title">{t('timer.centers')}</h2>
        <p className="p-note small">{t('timer.centersNote')}</p>
        <div className="item-list">
          {centers.map((center) => (
            <div className="item" key={center.id}>
              <div className="item-head">
                <b>{center.name}</b>
                <span className="pill">{t('common.sample')}</span>
              </div>
              <small>{center.area}</small>
            </div>
          ))}
        </div>
      </section>

      <button type="button" className="p-btn" onClick={() => setCode(randomAnonymousCode())}>
        <Icon name="shield" size={18} />
        {t('timer.code')}
      </button>

      {code ? (
        <div className="item code-card" role="status">
          <small>{t('timer.showCode')}</small>
          <b className="anon-code">{code}</b>
          <small>{t('timer.codeNote')}</small>
        </div>
      ) : null}

      <p className="p-note">{t('timer.demoNote')}</p>
    </SafeScreen>
  );
}

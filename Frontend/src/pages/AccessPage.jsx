import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';
import { idbGet } from '../services/storage.js';

const STEP_KEYS = ['case.step.received', 'case.step.assigned', 'case.step.booked'];

export function AccessPage({ go, onExit }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState('ussd');
  const [ussdCode, setUssdCode] = useState('*889#');
  const [session, setSession] = useState(false);
  const [log, setLog] = useState([]);
  const [reply, setReply] = useState('');
  const [sms, setSms] = useState([]);
  const [smsText, setSmsText] = useState('');
  const [caseData, setCaseData] = useState(null);
  const logRef = useRef(null);

  useEffect(() => {
    idbGet('case', null).then((saved) => setCaseData(saved || null));
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  const dial = () => {
    setSession(true);
    setReply('');
    setLog([t('access.ussdWelcome'), t('access.ussdMenu')]);
  };

  const sendReply = (event) => {
    event.preventDefault();
    const value = reply.trim();
    if (!value || !session) return;
    let response = t('access.invalid');
    let ended = false;
    if (value === '1') response = t('access.opt1');
    else if (value === '2') {
      response = caseData
        ? t('access.opt2', {
            id: caseData.id,
            status: t(STEP_KEYS[caseData.step] || STEP_KEYS[0]),
          })
        : t('access.opt2none');
    } else if (value === '3') response = t('access.opt3');
    else if (value === '4') response = t('access.opt4');
    else if (value === '0') {
      response = t('access.exit');
      ended = true;
    }
    setLog((current) => [...current, '> ' + value, response]);
    setReply('');
    if (ended) setSession(false);
  };

  const sendSms = (event) => {
    event.preventDefault();
    const value = smsText.trim();
    if (!value) return;
    setSms((current) => [
      ...current,
      { id: 'you-' + Date.now(), from: 'you', text: value },
      { id: 'system-' + Date.now(), from: 'system', text: t('access.smsReply') },
    ]);
    setSmsText('');
  };

  return (
    <SafeScreen title={t('access.title')} subtitle={t('access.intro')} onBack={() => go('safe')} onExit={onExit}>
      <div className="view-toggle" role="group" aria-label={t('access.title')}>
        <button
          type="button"
          className={'view-btn' + (mode === 'ussd' ? ' on' : '')}
          aria-pressed={mode === 'ussd'}
          onClick={() => setMode('ussd')}
        >
          <Icon name="phone" size={18} />
          {t('access.ussd')}
        </button>
        <button
          type="button"
          className={'view-btn' + (mode === 'sms' ? ' on' : '')}
          aria-pressed={mode === 'sms'}
          onClick={() => setMode('sms')}
        >
          <Icon name="text" size={18} />
          {t('access.sms')}
        </button>
      </div>

      {mode === 'ussd' ? (
        <div className="form-stack">
          <label className="p-lab" htmlFor="ussd-code">
            {t('access.number')}
          </label>
          <div className="p-row">
            <input
              id="ussd-code"
              className="p-in code-input"
              value={ussdCode}
              onChange={(event) => setUssdCode(event.target.value)}
              inputMode="tel"
            />
            <button type="button" className="p-btn" onClick={dial}>
              {t('access.dial')}
            </button>
          </div>

          <div className="ussd-log" role="log" aria-live="polite" ref={logRef}>
            {!log.length ? <p className="p-note">{t('access.ussdWelcome')}</p> : null}
            {log.map((line, index) => (
              <p key={index} className={line.startsWith('> ') ? 'user-line' : ''}>{line}</p>
            ))}
          </div>

          <form className="p-row" onSubmit={sendReply}>
            <label className="visually-hidden" htmlFor="ussd-reply">
              {t('access.reply')}
            </label>
            <input
              id="ussd-reply"
              className="p-in code-input"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder={t('access.reply')}
              inputMode="numeric"
              disabled={!session}
            />
            <button type="submit" className="p-btn" disabled={!session || !reply.trim()}>
              {t('access.sendReply')}
            </button>
          </form>
          <p className="p-note small">{t('access.demoNote')}</p>
        </div>
      ) : (
        <div className="form-stack">
          <div className="ussd-log sms-log" role="log" aria-live="polite">
            {!sms.length ? <p className="p-note">{t('access.demoNote')}</p> : null}
            {sms.map((message) => (
              <div className={'sms-bubble ' + message.from} key={message.id}>
                <small>{message.from === 'you' ? t('common.you') : t('access.sms')}</small>
                <p>{message.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendSms}>
            <label className="visually-hidden" htmlFor="sms-text">
              {t('access.smsPlaceholder')}
            </label>
            <textarea
              id="sms-text"
              className="p-in"
              rows={3}
              value={smsText}
              onChange={(event) => setSmsText(event.target.value)}
              placeholder={t('access.smsPlaceholder')}
            />
            <button type="submit" className="p-btn" disabled={!smsText.trim()}>
              <Icon name="send" size={18} />
              {t('access.sendSms')}
            </button>
          </form>
          <p className="p-note small">{t('access.demoNote')}</p>
        </div>
      )}
    </SafeScreen>
  );
}

import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Modal } from '../components/Modal.jsx';
import { Icon } from '../components/Icon.jsx';
import { idbDelete, idbGet, idbPut } from '../services/storage.js';
import { newCaseCode, sealText } from '../services/crypto.js';
import { contactSummary, readContact } from '../services/contact.js';
import { formatDateTime } from '../utils/date.js';

const SERVICE_KEYS = ['legal', 'health', 'counseling', 'shelter'];
const STEP_KEYS = ['case.step.received', 'case.step.assigned', 'case.step.booked'];
const CASE_KEY = 'case';

export function CasePage({ go, onExit, onToast, bloomPin }) {
  const { t, language } = useLanguage();
  const [caseData, setCaseData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [story, setStory] = useState('');
  const [services, setServices] = useState(() => new Set(['legal', 'health']));
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removePin, setRemovePin] = useState('');
  const [wrongPin, setWrongPin] = useState(false);

  useEffect(() => {
    let active = true;
    idbGet(CASE_KEY, null).then((saved) => {
      if (!active) return;
      setCaseData(saved || null);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleService = (key) => {
    setServices((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const createCase = async (event) => {
    event.preventDefault();
    if (!story.trim()) {
      onToast(t('case.needStory'));
      return;
    }
    if (!services.size) {
      onToast(t('case.needService'));
      return;
    }
    setBusy(true);
    try {
      const contact = readContact();
      const next = {
        id: newCaseCode(),
        ts: Date.now(),
        svc: SERVICE_KEYS.filter((key) => services.has(key)),
        how: contactSummary(contact, t),
        step: 0,
        funded: false,
        job: null,
        msgs: [],
        story: await sealText(bloomPin, story.trim()),
      };
      const saved = await idbPut(CASE_KEY, next);
      if (!saved) {
        onToast(t('vault.storageFull'));
        return;
      }
      setCaseData(next);
      setStory('');
    } catch {
      onToast(t('vault.couldNotSave'));
    } finally {
      setBusy(false);
    }
  };

  const removeCase = async () => {
    if (removePin !== bloomPin) {
      setWrongPin(true);
      return;
    }
    await idbDelete(CASE_KEY);
    setCaseData(null);
    setConfirmRemove(false);
    setRemovePin('');
    setWrongPin(false);
    onToast(t('case.removed'));
  };

  if (!bloomPin) {
    return (
      <SafeScreen title={t('case.title')} onBack={() => go('safe')} onExit={onExit}>
        <p className="p-note">{t('vault.couldNotUnlock')}</p>
        <button type="button" className="p-btn alt" onClick={() => go('safe')}>
          {t('common.back')}
        </button>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen title={t('case.title')} subtitle={t('case.intro')} onBack={() => go('safe')} onExit={onExit}>
      {!loaded ? <p className="p-note">{t('common.loading')}</p> : null}

      {loaded && !caseData ? (
        <form className="form-stack" onSubmit={createCase}>
          <label className="p-lab" htmlFor="case-story">
            {t('case.story')}
          </label>
          <textarea
            id="case-story"
            className="p-in"
            rows={5}
            value={story}
            onChange={(event) => setStory(event.target.value)}
            placeholder={t('case.storyPlaceholder')}
          />

          <fieldset className="fieldset">
            <legend>{t('case.who')}</legend>
            {SERVICE_KEYS.map((key) => (
              <label className="chk" key={key}>
                <input
                  type="checkbox"
                  checked={services.has(key)}
                  onChange={() => toggleService(key)}
                />
                {t('case.service.' + key)}
              </label>
            ))}
          </fieldset>

          <p className="p-note small">{t('case.contactNote')}</p>
          <p className="p-note small">{t('case.demoNote')}</p>
          <button type="submit" className="p-btn" disabled={busy}>
            <Icon name="case" size={18} />
            {busy ? t('common.loading') : t('case.create')}
          </button>
        </form>
      ) : null}

      {caseData ? (
        <div className="case-view">
          <section className="item case-number" aria-labelledby="case-number-label">
            <small id="case-number-label">{t('case.number')}</small>
            <b>{caseData.id}</b>
            <small>{t('case.created', { date: formatDateTime(caseData.ts, language) })}</small>
          </section>

          <section className="item">
            <small>{t('case.canSee')}</small>
            <p>{(caseData.svc || []).map((key) => t('case.service.' + key)).join(', ')}</p>
            <small>{t('case.contact', { value: caseData.how })}</small>
          </section>

          <section aria-labelledby="case-status">
            <h2 id="case-status" className="section-title">{t('case.status')}</h2>
            <ol className="steps">
              {STEP_KEYS.map((key, index) => (
                <li key={key} className={index <= caseData.step ? 'on' : ''}>
                  <span className="step-dot" aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ol>
          </section>

          {caseData.funded ? (
            <div className="item">
              <span className="pill">{t('case.funded')}</span>
              <small>{t('case.fundedNote')}</small>
            </div>
          ) : null}

          {caseData.job ? (
            <div className="item">
              <span className="pill">{t('case.work')}</span>
              <p>{caseData.job}</p>
              <small>{t('case.workNote')}</small>
            </div>
          ) : null}

          {caseData.msgs?.length ? (
            <section aria-labelledby="case-messages">
              <h2 id="case-messages" className="section-title">{t('case.messages')}</h2>
              {caseData.msgs.map((message, index) => (
                <div className="item" key={index}>
                  <p>{message.t}</p>
                  <small>{formatDateTime(message.ts, language)}</small>
                </div>
              ))}
            </section>
          ) : null}

          <p className="p-note">{t('case.storyLocked')}</p>
          <button type="button" className="p-btn alt danger" onClick={() => setConfirmRemove(true)}>
            {t('case.remove')}
          </button>
        </div>
      ) : null}

      {confirmRemove ? (
        <Modal title={t('case.remove')} onClose={() => setConfirmRemove(false)}>
          <p>{t('case.confirmRemove')}</p>
          <label className="p-lab" htmlFor="case-remove-pin">
            {t('settings.pin')}
          </label>
          <input
            id="case-remove-pin"
            className="p-in pin-input"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={removePin}
            onChange={(event) => {
              setRemovePin(event.target.value.replace(/\D/g, '').slice(0, 4));
              setWrongPin(false);
            }}
            autoFocus
          />
          {wrongPin ? <p className="inline-alert error" role="alert">{t('vault.wrongPin')}</p> : null}
          <div className="p-row">
            <button type="button" className="p-btn red" onClick={removeCase}>
              {t('common.delete')}
            </button>
            <button type="button" className="p-btn alt" onClick={() => setConfirmRemove(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </Modal>
      ) : null}
    </SafeScreen>
  );
}

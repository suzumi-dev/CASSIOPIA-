import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { StaffShell } from '../components/StaffShell.jsx';
import { Icon } from '../components/Icon.jsx';
import { idbGet, idbPut, LS_KEYS, readLS, writeLS } from '../services/storage.js';
import { contactSummary, readContact } from '../services/contact.js';
import { SAMPLE_SERVICES } from '../services/services.js';
import { formatDateTime } from '../utils/date.js';

const STEP_KEYS = ['case.step.received', 'case.step.assigned', 'case.step.booked'];
const JOBS = [
  'Sample partner: bakery and café chain',
  'Sample partner: garment factory',
  'Sample partner: women-led cooperative',
];

export function StaffCasePage() {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [caseData, setCaseData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [availability, setAvailability] = useState(() => readLS(LS_KEYS.availability, {}));

  const load = useCallback(async () => {
    const saved = await idbGet('case', null);
    setCaseData((current) =>
      JSON.stringify(current) === JSON.stringify(saved) ? current : saved || null
    );
    setLoaded(true);
  }, []);

  useEffect(() => {
    let active = true;
    idbGet('case', null).then((saved) => {
      if (!active) return;
      setCaseData(saved || null);
      setLoaded(true);
    });
    const interval = window.setInterval(load, 3000);
    const onFocus = () => {
      load();
      setAvailability(readLS(LS_KEYS.availability, {}));
    };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  const contact = readContact();
  const paused = contact.pause;
  const summary = contactSummary(contact, t);

  const updateCase = async (mutate) => {
    if (!caseData) return;
    const next = { ...caseData, svc: [...(caseData.svc || [])], msgs: [...(caseData.msgs || [])] };
    mutate(next);
    setCaseData(next);
    const saved = await idbPut('case', next);
    if (!saved) setNotice(t('staff.error'));
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      setNotice(t('staff.writeFirst'));
      return;
    }
    if (paused) {
      setNotice(t('staff.paused'));
      return;
    }
    setNotice('');
    setDraft('');
    await updateCase((next) => {
      next.msgs.push({ t: text, ts: Date.now() });
    });
  };

  const toggleAvailability = (name, checked) => {
    const next = { ...availability, [name]: checked };
    setAvailability(next);
    writeLS(LS_KEYS.availability, next);
  };

  return (
    <StaffShell title={t('staff.caseTitle')} subtitle={t('staff.caseIntro')} current="case">
      {!online ? <p className="inline-alert staff-alert" role="status">{t('staff.offline')}</p> : null}
      {notice ? <p className="inline-alert error staff-alert" role="status">{notice}</p> : null}

      {!loaded ? <p className="staff-empty">{t('staff.loading')}</p> : null}

      {loaded && !caseData ? (
        <div className="staff-card">
          <p>{t('staff.noCase')}</p>
        </div>
      ) : null}

      {caseData ? (
        <>
          <section className="staff-card" aria-labelledby="staff-case-id">
            <h2 id="staff-case-id">{caseData.id}</h2>
            <p>
              <small>{t('case.created', { date: formatDateTime(caseData.ts, language) })}</small>
            </p>
            <p>
              <strong>{t('case.canSee')}:</strong>{' '}
              {(caseData.svc || []).map((key) => t('case.service.' + key)).join(', ')}
            </p>
            <p>
              <strong>{t('contact.title')}:</strong> {summary}
            </p>
            {paused ? <p className="inline-alert error">{t('staff.paused')}</p> : null}
          </section>

          <section className="staff-card" aria-labelledby="staff-steps">
            <h2 id="staff-steps">{t('staff.steps')}</h2>
            <div className="step-buttons">
              {STEP_KEYS.map((key, index) => (
                <button
                  key={key}
                  type="button"
                  className={index <= caseData.step ? 'on' : ''}
                  aria-pressed={index <= caseData.step}
                  onClick={() => updateCase((next) => { next.step = index; })}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </section>

          <section className="staff-card" aria-labelledby="staff-support">
            <h2 id="staff-support">{t('staff.support')}</h2>
            <label className="chk">
              <input
                type="checkbox"
                checked={Boolean(caseData.funded)}
                onChange={(event) =>
                  updateCase((next) => {
                    next.funded = event.target.checked;
                  })
                }
              />
              {t('staff.fund')}
            </label>
            <label className="p-lab" htmlFor="staff-job">
              {t('staff.job')}
            </label>
            <select
              id="staff-job"
              className="p-in"
              value={caseData.job || ''}
              onChange={(event) =>
                updateCase((next) => {
                  next.job = event.target.value || null;
                })
              }
            >
              <option value="">{t('staff.job')}</option>
              {JOBS.map((job) => (
                <option key={job} value={job}>{job}</option>
              ))}
            </select>
          </section>

          <section className="staff-card" aria-labelledby="staff-message">
            <h2 id="staff-message">{t('staff.message')}</h2>
            <form onSubmit={sendMessage}>
              <label className="visually-hidden" htmlFor="staff-message-input">
                {t('staff.message')}
              </label>
              <textarea
                id="staff-message-input"
                className="p-in staff-input"
                rows={3}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t('staff.messagePlaceholder')}
                disabled={paused}
              />
              <button type="submit" className="p-btn" disabled={paused}>
                <Icon name="send" size={18} />
                {t('staff.sendMessage')}
              </button>
            </form>
            {caseData.msgs?.length ? (
              <div className="staff-messages">
                {caseData.msgs.map((message, index) => (
                  <div className="staff-message" key={index}>
                    <p>{message.t}</p>
                    <small>{formatDateTime(message.ts, language)}</small>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      <section className="staff-card" aria-labelledby="staff-availability">
        <h2 id="staff-availability">{t('staff.availability')}</h2>
        {SAMPLE_SERVICES.length ? (
          <div className="availability-list">
            {SAMPLE_SERVICES.map((service) => {
              const open = service.name in availability ? Boolean(availability[service.name]) : service.available;
              return (
                <label className="chk" key={service.id}>
                  <input
                    type="checkbox"
                    checked={open}
                    onChange={(event) => toggleAvailability(service.name, event.target.checked)}
                  />
                  <span>{service.name}</span>
                  <span className={'pill' + (open ? '' : ' no')}>
                    {open ? t('find.open') : t('find.full')}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <p>{t('staff.noAvailability')}</p>
        )}
        <p className="p-note small">{t('staff.demoNote')}</p>
      </section>
    </StaffShell>
  );
}

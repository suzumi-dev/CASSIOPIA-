import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { StaffShell } from '../components/StaffShell.jsx';
import { Icon } from '../components/Icon.jsx';
import { getStaffSampleResponse } from '../services/staffGuide.js';

let idCounter = 0;
const nextId = () => {
  idCounter += 1;
  return 'staff-' + idCounter;
};

export function StaffGuidelinesPage() {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const timerRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, loading]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const ask = (raw) => {
    const question = String(raw || '').trim();
    if (!question) {
      setError(t('staff.empty'));
      return;
    }
    if (loading) return;
    setError('');
    setInput('');
    setMessages((current) => [
      ...current,
      { id: nextId(), role: 'user', text: question },
    ]);
    setLoading(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      try {
        const response = getStaffSampleResponse(question, language);
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: 'assistant',
            title: response.title,
            sections: response.sections,
          },
        ]);
      } catch {
        setError(t('staff.error'));
      } finally {
        setLoading(false);
      }
    }, 650);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    ask(input);
  };

  const clear = () => {
    window.clearTimeout(timerRef.current);
    setLoading(false);
    setError('');
    setInput('');
    setMessages([]);
  };

  const suggestions = [t('staff.q1'), t('staff.q2'), t('staff.q3'), t('staff.q4'), t('staff.q5')];

  return (
    <StaffShell title={t('staff.title')} subtitle={t('staff.intro')}>
      <div className="staff-chat">
        <div className="chat-toolbar">
          <span className="tag">{t('staff.sampleLabel')}</span>
          {!online ? <span className="tag warn">{t('staff.offline')}</span> : null}
        </div>

        {error ? <p className="inline-alert error staff-alert" role="alert">{error}</p> : null}

        <div className="chat-log staff-log" role="log" aria-live="polite" ref={listRef}>
          {!messages.length && !loading ? (
            <p className="staff-empty">{t('staff.intro')}</p>
          ) : null}
          {messages.map((message) =>
            message.role === 'user' ? (
              <article className="bubble from-user" key={message.id}>
                <small>{t('common.you')}</small>
                <p>{message.text}</p>
              </article>
            ) : (
              <article className="bubble from-guide staff-answer" key={message.id}>
                <small>{t('staff.sampleLabel')}</small>
                <h3>{message.title}</h3>
                {message.sections.map((section) => (
                  <section key={section.heading}>
                    <h4>{section.heading}</h4>
                    <p>{section.body}</p>
                  </section>
                ))}
                <em className="fallback-label">{t('staff.sampleLabel')}</em>
              </article>
            )
          )}
          {loading ? (
            <div className="bubble from-guide typing" role="status" aria-live="polite">
              <small>{t('staff.sampleLabel')}</small>
              <p>{t('staff.thinking')}</p>
            </div>
          ) : null}
        </div>

        <div className="suggestions">
          <span>{t('staff.suggestions')}</span>
          <div className="suggestion-row">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                className="suggestion"
                onClick={() => ask(suggestion)}
                disabled={loading}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <form className="staff-compose" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="staff-question">
            {t('staff.placeholder')}
          </label>
          <textarea
            id="staff-question"
            className="p-in staff-input"
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('staff.placeholder')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                ask(input);
              }
            }}
          />
          <div className="chat-actions">
            <button type="button" className="p-btn alt" onClick={clear} disabled={loading}>
              {t('staff.clear')}
            </button>
            <button type="submit" className="p-btn" disabled={loading || !input.trim()}>
              <Icon name="send" size={18} />
              {t('staff.send')}
            </button>
          </div>
        </form>
      </div>
    </StaffShell>
  );
}

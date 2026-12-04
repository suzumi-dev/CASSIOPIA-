import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';
import { localFallback, requestGuide } from '../services/guide.js';

let messageId = 0;
const nextId = () => {
  messageId += 1;
  return 'msg-' + messageId;
};

export function GuidePage({ go, onExit }) {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [messages, setMessages] = useState(() => [
    { id: nextId(), role: 'assistant', text: t('guide.greeting'), greeting: true },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, loading]);

  useEffect(() => () => requestRef.current?.abort(), []);

  const sendMessage = useCallback(
    async (raw, retry = false) => {
      const text = String(raw || '').trim();
      if (!text || loading) return;
      if (!online) {
        setError(t('guide.offline'));
        return;
      }
      setError('');
      const userMessage = { id: nextId(), role: 'user', text };
      const history = messages
        .filter((message) => !message.greeting)
        .map((message) => ({
          role: message.role === 'user' ? 'user' : 'model',
          text: message.text,
        }));
      if (!retry) setMessages((current) => [...current, userMessage]);
      setInput('');
      setLoading(true);
      const controller = new AbortController();
      requestRef.current = controller;
      try {
        const data = await requestGuide({
          message: text,
          language,
          history,
          signal: controller.signal,
        });
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: 'assistant',
            text: data.reply,
            limits: data.limits_notice,
            fallback: data.source === 'development-fallback',
          },
        ]);
      } catch (requestError) {
        if (requestError?.name === 'AbortError') return;
        const fallback = localFallback(language);
        setError(t('guide.error'));
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: 'assistant',
            text: fallback.reply,
            limits: fallback.limits_notice,
            fallback: true,
          },
        ]);
      } finally {
        setLoading(false);
        requestRef.current = null;
      }
    },
    [language, loading, messages, online, t]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleClear = () => {
    requestRef.current?.abort();
    setLoading(false);
    setError('');
    setInput('');
    setMessages([{ id: nextId(), role: 'assistant', text: t('guide.greeting'), greeting: true }]);
  };

  const suggestions = [
    t('guide.suggestion1'),
    t('guide.suggestion2'),
    t('guide.suggestion3'),
    t('guide.suggestion4'),
  ];
  const lastUserText = [...messages].reverse().find((message) => message.role === 'user')?.text || '';

  return (
    <SafeScreen title={t('guide.title')} subtitle={t('guide.intro')} onBack={() => go('safe')} onExit={onExit}>
      <div className="chat">
        <p className="p-note chat-notice">{t('guide.notice')}</p>

        {!online ? <p className="inline-alert" role="status">{t('offline.guide')}</p> : null}
        {error ? (
          <div className="inline-alert error" role="alert">
            <span>{error}</span>
            {online ? (
              <button type="button" className="linkbtn" onClick={() => sendMessage(lastUserText, true)} disabled={!lastUserText}>
                {t('common.retry')}
              </button>
            ) : null}
          </div>
        ) : null}

        <div
          className="chat-log"
          role="log"
          aria-live="polite"
          aria-label={t('guide.title')}
          ref={listRef}
        >
          {messages.map((message) => (
            <article
              key={message.id}
              className={'bubble ' + (message.role === 'user' ? 'from-user' : 'from-guide')}
            >
              <small>{message.role === 'user' ? t('guide.you') : t('guide.guide')}</small>
              <p>{message.text}</p>
              {message.fallback ? <em className="fallback-label">{t('guide.fallback')}</em> : null}
              {message.limits ? <span className="bubble-limits">{message.limits}</span> : null}
            </article>
          ))}
          {loading ? (
            <div className="bubble from-guide typing" role="status" aria-live="polite">
              <small>{t('guide.guide')}</small>
              <p>{t('guide.thinking')}</p>
            </div>
          ) : null}
        </div>

        <div className="suggestions" aria-label={t('guide.suggestions')}>
          <span>{t('guide.suggestions')}</span>
          <div className="suggestion-row">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                className="suggestion"
                onClick={() => sendMessage(suggestion)}
                disabled={loading}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <form className="chat-compose" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="guide-input">
            {t('guide.placeholder')}
          </label>
          <textarea
            id="guide-input"
            className="p-in"
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('guide.placeholder')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                sendMessage(input);
              }
            }}
          />
          <div className="chat-actions">
            <button type="button" className="p-btn alt" onClick={handleClear} disabled={loading}>
              {t('guide.clear')}
            </button>
            <button type="submit" className="p-btn" disabled={loading || !input.trim()}>
              <Icon name="send" size={18} />
              {t('guide.send')}
            </button>
          </div>
        </form>

        <details className="dev-note">
          <summary>{t('common.demo')}</summary>
          <p>{t('guide.connection')}</p>
        </details>
      </div>
    </SafeScreen>
  );
}

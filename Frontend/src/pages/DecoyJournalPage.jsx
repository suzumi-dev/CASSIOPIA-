import { useLanguage } from '../context/LanguageContext.jsx';
import { addDays, formatShort, startOfToday } from '../utils/date.js';

export function DecoyJournalPage({ onLock }) {
  const { t, language } = useLanguage();
  const today = startOfToday();
  const notes = [
    [1, t('journal.entry1')],
    [3, t('journal.entry2')],
    [6, t('journal.entry3')],
    [9, t('journal.entry4')],
  ];

  return (
    <section className="screen active journal-screen" aria-label={t('journal.title')}>
      <div className="journal-head">
        <h1>{t('journal.title')}</h1>
        <button type="button" onClick={onLock}>
          {t('journal.lock')}
        </button>
      </div>
      <div className="entries">
        {notes.map(([daysAgo, text]) => (
          <article className="entry" key={daysAgo}>
            <small>{formatShort(addDays(today, -daysAgo), language)}</small>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

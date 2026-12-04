import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { Icon } from '../components/Icon.jsx';
import { OfflineBanner } from '../components/OfflineBanner.jsx';
import { Utilities } from '../components/Utilities.jsx';
import { LS_KEYS, readLS, writeLS } from '../services/storage.js';
import {
  SYMPTOM_KEYS,
  TIP_KEYS,
  getPredictedSet,
  getSummary,
  normaliseTrackerState,
} from '../services/tracker.js';
import {
  addDays,
  daysBetween,
  formatLongDate,
  formatMonth,
  formatShort,
  isoDate,
  startOfToday,
} from '../utils/date.js';

const HOLD_MS = 1000;
const RING_CIRCUMFERENCE = 464.96;
const SYMPTOM_ENGLISH = {
  'symptoms.cramps': 'Cramps',
  'symptoms.headache': 'Headache',
  'symptoms.tired': 'Tired',
  'symptoms.bloating': 'Bloating',
  'symptoms.moodSwings': 'Mood swings',
  'symptoms.fine': 'Feeling fine',
};
const WEEKDAY_KEYS = [
  'weekdays.mon',
  'weekdays.tue',
  'weekdays.wed',
  'weekdays.thu',
  'weekdays.fri',
  'weekdays.sat',
  'weekdays.sun',
];

export function TrackerPage({ onUnlock, onToast }) {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [tracker, setTracker] = useState(() => normaliseTrackerState(readLS(LS_KEYS.tracker, null)));
  const [view, setView] = useState('today');
  const [viewMonth, setViewMonth] = useState(() => {
    const today = startOfToday();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const viewsRef = useRef(null);
  const holdTimer = useRef(null);
  const justOpened = useRef(false);

  useEffect(() => {
    writeLS(LS_KEYS.tracker, tracker);
  }, [tracker]);

  useEffect(() => {
    if (viewsRef.current) viewsRef.current.scrollTop = 0;
  }, [view]);

  const summary = useMemo(() => getSummary(tracker), [tracker]);
  const predicted = useMemo(() => getPredictedSet(summary), [summary]);
  const today = startOfToday();
  const todayKey = isoDate(today);

  const setViewSafe = useCallback((next) => setView(next), []);

  const toggleDay = useCallback(
    (date) => {
      if (date > startOfToday()) {
        onToast(t('tracker.onlyPast'));
        return;
      }
      const key = isoDate(date);
      setTracker((previous) => {
        const logged = { ...previous.logged };
        if (logged[key]) delete logged[key];
        else logged[key] = true;
        return { ...previous, logged };
      });
    },
    [onToast, t]
  );

  const toggleSymptom = useCallback((key) => {
    const english = SYMPTOM_ENGLISH[key];
    setTracker((previous) => {
      const list = previous.symptoms[todayKey] || [];
      const hasSymptom = list.includes(key) || list.includes(english);
      const nextList = hasSymptom
        ? list.filter((item) => item !== key && item !== english)
        : [...list, key];
      return { ...previous, symptoms: { ...previous.symptoms, [todayKey]: nextList } };
    });
  }, [todayKey]);

  const startHold = useCallback(() => {
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      justOpened.current = true;
      onUnlock();
    }, HOLD_MS);
  }, [onUnlock]);

  const cancelHold = useCallback(() => {
    clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }, []);

  useEffect(() => () => clearTimeout(holdTimer.current), []);

  const handleLogoClick = () => {
    if (justOpened.current) {
      justOpened.current = false;
      return;
    }
    setViewSafe('today');
  };

  let ringNumber = '–';
  let ringLabel = t('tracker.logFirst');
  let todaySub = t('tracker.predictionsAfter');
  let progress = 0;

  if (summary.next) {
    const diff = daysBetween(today, summary.next);
    const cycleDay = daysBetween(summary.last.start, today) + 1;
    if (diff > 0) {
      ringNumber = diff;
      ringLabel = diff === 1 ? t('tracker.dayUntil') : t('tracker.daysUntil');
    } else if (diff === 0) {
      ringNumber = t('common.today');
      ringLabel = t('tracker.expectedToday');
    } else {
      ringNumber = Math.abs(diff);
      ringLabel = Math.abs(diff) === 1 ? t('tracker.dayLate') : t('tracker.daysLate');
    }
    todaySub = t('tracker.expectedOn', {
      date: formatShort(summary.next, language),
      day: cycleDay,
    });
    progress = Math.max(0, Math.min(1, cycleDay / summary.avgCycle));
  }

  const chosenSymptoms = tracker.symptoms[todayKey] || [];
  const tipKey = TIP_KEYS[today.getDate() % TIP_KEYS.length];

  const calendarCells = [];
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < offset; i += 1) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const key = isoDate(date);
    const isLogged = Boolean(tracker.logged[key]);
    const isPredicted = predicted.has(key);
    calendarCells.push({
      date,
      key,
      day,
      isLogged,
      isPredicted,
      isToday: key === todayKey,
    });
  }

  const recentLengths = summary.lengths.slice(-6);
  const maxLength = recentLengths.length ? Math.max(...recentLengths, 35) : 35;

  return (
    <section className="screen active tracker-screen" aria-label={t('nav.today')}>
      <header className="t-head">
        <button
          type="button"
          id="logo"
          className="logo"
          aria-label={t('app.home')}
          title={t('app.home')}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            startHold();
          }}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
              event.preventDefault();
              startHold();
            }
          }}
          onKeyUp={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              cancelHold();
            }
          }}
          onBlur={cancelHold}
          onContextMenu={(event) => event.preventDefault()}
          onClick={handleLogoClick}
        >
          <Icon name="flower" size={28} />
        </button>
        <div className="t-title">
          {t('app.name')}
          <small>{t('app.tagline')}</small>
        </div>
        <Utilities />
      </header>

      {!online ? <OfflineBanner /> : null}

      <div className="views" ref={viewsRef}>
        <div className={'view' + (view === 'today' ? ' active' : '')} id="view-today">
          <div className="ring-wrap">
            <svg className="ring" viewBox="0 0 180 180" aria-hidden="true">
              <circle className="ring-bg" cx="90" cy="90" r="74" />
              <circle
                className="ring-fg"
                cx="90"
                cy="90"
                r="74"
                style={{ strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress) }}
              />
            </svg>
            <div className="ring-text">
              <div className={'ring-num' + (ringNumber === t('common.today') ? ' today' : '')}>
                {ringNumber}
              </div>
              <div className="ring-label">{ringLabel}</div>
            </div>
          </div>
          <p className="sub">{todaySub}</p>
          <button
            type="button"
            className={'primary' + (tracker.logged[todayKey] ? ' ghost' : '')}
            onClick={() => toggleDay(today)}
          >
            {tracker.logged[todayKey] ? t('tracker.removeLog') : t('tracker.logPeriod')}
          </button>

          <h2>{t('tracker.feeling')}</h2>
          <div className="chips" role="group" aria-label={t('tracker.feeling')}>
            {SYMPTOM_KEYS.map((key) => {
              const label = t(key);
              const pressed =
                chosenSymptoms.includes(key) || chosenSymptoms.includes(SYMPTOM_ENGLISH[key]);
              return (
                <button
                  key={key}
                  type="button"
                  className="chip"
                  aria-pressed={pressed}
                  onClick={() => toggleSymptom(key)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="tip">{t(tipKey)}</p>
        </div>

        <div className={'view' + (view === 'cal' ? ' active' : '')} id="view-cal">
          <div className="cal-head">
            <button
              type="button"
              className="cal-nav"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              aria-label={t('tracker.prevMonth')}
            >
              <Icon name="left" size={20} />
            </button>
            <h2 id="cal-title">{formatMonth(viewMonth, language)}</h2>
            <button
              type="button"
              className="cal-nav"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              aria-label={t('tracker.nextMonth')}
            >
              <Icon name="right" size={20} />
            </button>
          </div>
          <div className="cal-week" aria-hidden="true">
            {WEEKDAY_KEYS.map((key) => (
              <span key={key}>{t(key)}</span>
            ))}
          </div>
          <div className="cal-grid" role="group" aria-label={t('a11y.periodCalendar')}>
            {calendarCells.map((cell, index) =>
              cell === null ? (
                <div key={'empty-' + index} className="day empty" aria-hidden="true" />
              ) : (
                <button
                  key={cell.key}
                  type="button"
                  className={
                    'day' +
                    (cell.isLogged ? ' logged' : cell.isPredicted ? ' predicted' : '') +
                    (cell.isToday ? ' today' : '')
                  }
                  aria-pressed={cell.isLogged}
                  aria-label={
                    formatLongDate(cell.date, language) +
                    (cell.isLogged
                      ? ', ' + t('tracker.logged')
                      : cell.isPredicted
                        ? ', ' + t('tracker.predicted')
                        : '')
                  }
                  onClick={() => toggleDay(cell.date)}
                >
                  {cell.day}
                </button>
              )
            )}
          </div>
          <div className="legend" aria-label={t('tracker.legend')}>
            <span>
              <i className="swatch period" /> {t('tracker.period')}
            </span>
            <span>
              <i className="swatch expected" /> {t('tracker.expected')}
            </span>
            <span>
              <i className="swatch today" /> {t('tracker.today')}
            </span>
          </div>
          <p className="tip">{t('tracker.tapDay')}</p>
        </div>

        <div className={'view' + (view === 'insights' ? ' active' : '')} id="view-insights">
          <div className="stats">
            <div className="stat">
              <b>{summary.avgCycle}</b>
              <span>{t('tracker.avgCycle')}</span>
            </div>
            <div className="stat">
              <b>{summary.avgLength}</b>
              <span>{t('tracker.avgPeriod')}</span>
            </div>
            <div className="stat">
              <b>{summary.last ? formatShort(summary.last.start, language) : '–'}</b>
              <span>{t('tracker.lastStarted')}</span>
            </div>
            <div className="stat">
              <b>{summary.runs.length}</b>
              <span>{t('tracker.periodsLogged')}</span>
            </div>
          </div>
          <h2>{t('tracker.recent')}</h2>
          {recentLengths.length ? (
            <div className="bars">
              {recentLengths.map((length, index) => (
                <div
                  className="bar"
                  key={index}
                  role="img"
                  aria-label={t('tracker.cycleLength', { n: length })}
                >
                  <em>{length}</em>
                  <i style={{ height: Math.round((length / maxLength) * 100) + '%' }} />
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-note">{t('tracker.emptyInsights')}</p>
          )}
        </div>
      </div>

      <nav className="nav" aria-label={t('a11y.mainNav')}>
        <button
          type="button"
          data-view="today"
          aria-current={view === 'today' ? 'page' : undefined}
          onClick={() => setViewSafe('today')}
        >
          <Icon name="today" size={23} />
          {t('nav.today')}
        </button>
        <button
          type="button"
          data-view="cal"
          aria-current={view === 'cal' ? 'page' : undefined}
          onClick={() => setViewSafe('cal')}
        >
          <Icon name="cal" size={23} />
          {t('nav.calendar')}
        </button>
        <button
          type="button"
          data-view="insights"
          aria-current={view === 'insights' ? 'page' : undefined}
          onClick={() => setViewSafe('insights')}
        >
          <Icon name="chart" size={23} />
          {t('nav.insights')}
        </button>
      </nav>
    </section>
  );
}

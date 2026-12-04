import {
  addDays,
  daysBetween,
  isoDate,
  mean,
  parseISODate,
  startOfToday,
} from '../utils/date.js';

export const SYMPTOM_KEYS = [
  'symptoms.cramps',
  'symptoms.headache',
  'symptoms.tired',
  'symptoms.bloating',
  'symptoms.moodSwings',
  'symptoms.fine',
];

export const TIP_KEYS = ['tips.water', 'tips.stretch', 'tips.tracking', 'tips.iron'];

export function seedTrackerState() {
  const today = startOfToday();
  const logged = {};
  [62, 34, 6].forEach((back) => {
    for (let i = 0; i < 5; i += 1) {
      const date = addDays(today, -back + i);
      if (date <= today) logged[isoDate(date)] = true;
    }
  });
  return { logged, symptoms: {} };
}

export function normaliseTrackerState(state) {
  if (!state || typeof state !== 'object' || !state.logged) return seedTrackerState();
  return {
    logged: state.logged,
    symptoms: state.symptoms && typeof state.symptoms === 'object' ? state.symptoms : {},
  };
}

export function getRuns(state) {
  const days = Object.keys(state.logged).filter((key) => state.logged[key]).sort();
  const runs = [];
  let current = null;
  days.forEach((key) => {
    const date = parseISODate(key);
    if (current && daysBetween(current.last, date) === 1) {
      current.last = date;
      current.len += 1;
    } else {
      if (current) runs.push(current);
      current = { start: date, last: date, len: 1 };
    }
  });
  if (current) runs.push(current);
  return runs;
}

export function cycleLengths(runs) {
  const lengths = [];
  for (let i = 1; i < runs.length; i += 1) {
    const length = daysBetween(runs[i - 1].start, runs[i].start);
    if (length >= 15 && length <= 60) lengths.push(length);
  }
  return lengths;
}

export function getSummary(state) {
  const runs = getRuns(state);
  const lengths = cycleLengths(runs);
  const avgCycle = lengths.length ? Math.round(mean(lengths.slice(-6))) : 28;
  const periodLengths = runs.map((run) => run.len).filter((length) => length >= 1 && length <= 10);
  const avgLength = periodLengths.length ? Math.round(mean(periodLengths)) : 5;
  const last = runs.length ? runs[runs.length - 1] : null;
  const next = last ? addDays(last.start, avgCycle) : null;
  return { runs, lengths, avgCycle, avgLength, last, next };
}

export function getPredictedSet(summary) {
  const set = new Set();
  if (!summary.next) return set;
  const today = startOfToday();
  for (let i = 0; i < summary.avgLength; i += 1) {
    const date = addDays(summary.next, i);
    if (date >= today) set.add(isoDate(date));
  }
  return set;
}

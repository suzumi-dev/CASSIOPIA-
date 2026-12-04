export const pad2 = (n) => String(n).padStart(2, '0');

export const isoDate = (date) =>
  date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());

export const parseISODate = (value) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (date, amount) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);

export const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const daysBetween = (a, b) => Math.round((b - a) / 86400000);

export const localeFor = (lang) => (lang === 'am' ? 'am-ET' : 'en-GB');

export const formatShort = (date, lang = 'en') =>
  date.toLocaleDateString(localeFor(lang), { month: 'short', day: 'numeric' });

export const formatMonth = (date, lang = 'en') =>
  date.toLocaleDateString(localeFor(lang), { month: 'long', year: 'numeric' });

export const formatLongDate = (date, lang = 'en') =>
  date.toLocaleDateString(localeFor(lang), {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export const formatDateTime = (timestamp, lang = 'en') =>
  new Date(timestamp).toLocaleString(localeFor(lang), {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;

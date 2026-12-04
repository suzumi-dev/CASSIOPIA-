import { LS_KEYS, readLS, writeLS } from './storage.js';

export const CHANNELS = ['app', 'text'];
export const HOURS = ['anytime', 'weekdays', 'evenings', 'after'];

const DEFAULT_CONTACT = {
  channel: 'app',
  hours: 'anytime',
  pause: false,
  contacts: [],
};

function normaliseChannel(value) {
  if (CHANNELS.includes(value)) return value;
  if (String(value || '').toLowerCase().includes('text')) return 'text';
  return 'app';
}

function normaliseHours(value) {
  if (HOURS.includes(value)) return value;
  const lower = String(value || '').toLowerCase();
  if (lower.includes('weekday')) return 'weekdays';
  if (lower.includes('evening')) return 'evenings';
  if (lower.includes('after')) return 'after';
  return 'anytime';
}

export function readContact() {
  const saved = readLS(LS_KEYS.contact, null) || {};
  return {
    channel: normaliseChannel(saved.channel),
    hours: normaliseHours(saved.hours),
    pause: Boolean(saved.pause),
    contacts: Array.isArray(saved.contacts)
      ? saved.contacts
          .map((contact) => ({
            name: String(contact?.name || ''),
            phone: String(contact?.phone || ''),
          }))
          .slice(0, 3)
      : [],
  };
}

export function writeContact(contact) {
  return writeLS(LS_KEYS.contact, {
    channel: normaliseChannel(contact.channel),
    hours: normaliseHours(contact.hours),
    pause: Boolean(contact.pause),
    contacts: (contact.contacts || [])
      .map((item) => ({ name: item.name || '', phone: item.phone || '' }))
      .filter((item) => item.name || item.phone)
      .slice(0, 3),
  });
}

export function contactSummary(contact, t) {
  if (contact.pause) return t('staff.paused');
  return `${t('contact.channel.' + contact.channel)}. ${t('contact.hours.' + contact.hours)}.`;
}

export function trustedContactNames(contact, t) {
  const names = (contact.contacts || []).map((item) => item.name).filter(Boolean);
  return names.length ? names.join(', ') : t('contact.fallbackNames');
}

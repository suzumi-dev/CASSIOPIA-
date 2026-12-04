import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';
import { CHANNELS, HOURS, readContact, writeContact } from '../services/contact.js';

function withSlots(contacts) {
  const rows = Array.isArray(contacts) ? contacts.slice(0, 3) : [];
  while (rows.length < 3) rows.push({ name: '', phone: '' });
  return rows;
}

export function ContactPage({ go, onExit, onToast }) {
  const { t } = useLanguage();
  const [contact, setContact] = useState(() => {
    const saved = readContact();
    return { ...saved, contacts: withSlots(saved.contacts) };
  });

  const updateContact = (index, field, value) => {
    setContact((current) => {
      const rows = current.contacts.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      );
      return { ...current, contacts: rows };
    });
  };

  const save = (event) => {
    event.preventDefault();
    const saved = writeContact(contact);
    if (!saved) {
      onToast(t('vault.storageFull'));
      return;
    }
    onToast(t('contact.saved'));
  };

  return (
    <SafeScreen title={t('contact.title')} subtitle={t('contact.intro')} onBack={() => go('safe')} onExit={onExit}>
      <form className="form-stack" onSubmit={save}>
        <label className="p-lab" htmlFor="contact-channel">
          {t('contact.channel')}
        </label>
        <select
          id="contact-channel"
          className="p-in"
          value={contact.channel}
          onChange={(event) => setContact((current) => ({ ...current, channel: event.target.value }))}
        >
          {CHANNELS.map((code) => (
            <option key={code} value={code}>
              {t('contact.channel.' + code)}
            </option>
          ))}
        </select>

        <label className="p-lab" htmlFor="contact-hours">
          {t('contact.hours')}
        </label>
        <select
          id="contact-hours"
          className="p-in"
          value={contact.hours}
          onChange={(event) => setContact((current) => ({ ...current, hours: event.target.value }))}
        >
          {HOURS.map((code) => (
            <option key={code} value={code}>
              {t('contact.hours.' + code)}
            </option>
          ))}
        </select>

        <label className="chk">
          <input
            type="checkbox"
            checked={contact.pause}
            onChange={(event) => setContact((current) => ({ ...current, pause: event.target.checked }))}
          />
          {t('contact.pause')}
        </label>

        <p className="p-note">{t('contact.note')}</p>

        <fieldset className="fieldset">
          <legend>{t('contact.trusted')}</legend>
          {contact.contacts.map((row, index) => (
            <div className="contact-row" key={index}>
              <label className="visually-hidden" htmlFor={'contact-name-' + index}>
                {t('contact.name')} {index + 1}
              </label>
              <input
                id={'contact-name-' + index}
                className="p-in"
                type="text"
                value={row.name}
                placeholder={t('contact.name')}
                onChange={(event) => updateContact(index, 'name', event.target.value)}
              />
              <label className="visually-hidden" htmlFor={'contact-phone-' + index}>
                {t('contact.phone')} {index + 1}
              </label>
              <input
                id={'contact-phone-' + index}
                className="p-in"
                type="tel"
                inputMode="tel"
                value={row.phone}
                placeholder={t('contact.phone')}
                onChange={(event) => updateContact(index, 'phone', event.target.value)}
              />
            </div>
          ))}
        </fieldset>

        <button type="submit" className="p-btn">
          <Icon name="check" size={18} />
          {t('common.save')}
        </button>
        <p className="p-note small">{t('contact.demoNote')}</p>
      </form>
    </SafeScreen>
  );
}

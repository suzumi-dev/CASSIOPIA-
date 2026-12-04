import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Modal } from '../components/Modal.jsx';
import { Icon } from '../components/Icon.jsx';
import { idbGet, idbPut } from '../services/storage.js';
import { sealText, sha256Hex, unsealText } from '../services/crypto.js';
import { formatDateTime } from '../utils/date.js';

const MAX_PHOTO = 1500000;
const VAULT_KEY = 'vault';

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function VaultPage({ go, onExit, onToast, bloomPin }) {
  const { t, language } = useLanguage();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePin, setDeletePin] = useState('');
  const [wrongPin, setWrongPin] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    idbGet(VAULT_KEY, []).then((saved) => {
      if (!active) return;
      setItems(Array.isArray(saved) ? saved : []);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const addItem = useCallback(
    async (kind, name, data) => {
      if (!bloomPin) {
        onToast(t('vault.couldNotSave'));
        return;
      }
      setBusy(true);
      try {
        const sealed = await sealText(bloomPin, data);
        const hash = await sha256Hex(data);
        const item = {
          id: newId(),
          ts: Date.now(),
          kind,
          name,
          hash,
          ...sealed,
        };
        const next = [item, ...items];
        const saved = await idbPut(VAULT_KEY, next);
        if (!saved) {
          onToast(t('vault.storageFull'));
          return;
        }
        setItems(next);
        onToast(t('vault.saved'));
      } catch {
        onToast(t('vault.couldNotSave'));
      } finally {
        setBusy(false);
      }
    },
    [bloomPin, items, onToast, t]
  );

  const saveNote = async () => {
    const value = text.trim();
    if (!value) {
      onToast(t('vault.needText'));
      return;
    }
    await addItem('note', t('vault.write') + ' · ' + formatDateTime(Date.now(), language), value);
    setText('');
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_PHOTO) {
      onToast(t('vault.photoTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => addItem('photo', file.name, String(reader.result || ''));
    reader.onerror = () => onToast(t('vault.couldNotSave'));
    reader.readAsDataURL(file);
  };

  const openItem = async (item) => {
    try {
      const data = await unsealText(bloomPin, item);
      setPreview({ item, data });
    } catch {
      onToast(t('vault.couldNotUnlock'));
    }
  };

  const confirmDelete = async () => {
    if (deletePin !== bloomPin) {
      setWrongPin(true);
      return;
    }
    const next = items.filter((item) => item.id !== deleteTarget);
    const saved = await idbPut(VAULT_KEY, next);
    if (!saved) {
      onToast(t('vault.storageFull'));
      return;
    }
    setItems(next);
    setDeleteTarget(null);
    setDeletePin('');
    setWrongPin(false);
    onToast(t('vault.deleted'));
  };

  if (!bloomPin) {
    return (
      <SafeScreen title={t('vault.title')} onBack={() => go('safe')} onExit={onExit}>
        <p className="p-note">{t('vault.couldNotUnlock')}</p>
        <button type="button" className="p-btn alt" onClick={() => go('safe')}>
          {t('common.back')}
        </button>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen title={t('vault.title')} subtitle={t('vault.intro')} onBack={() => go('safe')} onExit={onExit}>
      <section className="panel" aria-labelledby="vault-write">
        <h2 id="vault-write">{t('vault.write')}</h2>
        <label className="visually-hidden" htmlFor="vault-note">
          {t('vault.write')}
        </label>
        <textarea
          id="vault-note"
          className="p-in"
          rows={4}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('vault.placeholder')}
        />
        <div className="p-row">
          <button type="button" className="p-btn" onClick={saveNote} disabled={busy}>
            <Icon name="vault" size={18} />
            {t('vault.saveNote')}
          </button>
          <button type="button" className="p-btn alt" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="download" size={18} />
            {t('vault.addPhoto')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhoto}
            aria-label={t('vault.addPhoto')}
          />
        </div>
        <p className="p-note small">{t('vault.encryptedNote')}</p>
      </section>

      <section aria-labelledby="vault-items">
        <h2 id="vault-items" className="section-title">{t('vault.title')}</h2>
        {!loaded ? <p className="p-note">{t('common.loading')}</p> : null}
        {loaded && !items.length ? <p className="p-note">{t('vault.empty')}</p> : null}
        <div className="item-list">
          {items.map((item) => (
            <article className="item" key={item.id}>
              <div className="item-head">
                <b>{item.name}</b>
                <span className="pill">{item.kind === 'photo' ? t('vault.addPhoto') : t('vault.write')}</span>
              </div>
              <small>{t('vault.savedAt', { date: formatDateTime(item.ts, language) })}</small>
              <small className="mono">{t('vault.fingerprint')}: {item.hash.slice(0, 20)}…</small>
              <div className="p-row">
                <button type="button" className="p-btn alt" onClick={() => openItem(item)}>
                  {t('common.open')}
                </button>
                <button
                  type="button"
                  className="p-btn alt danger"
                  onClick={() => {
                    setDeleteTarget(item.id);
                    setDeletePin('');
                    setWrongPin(false);
                  }}
                >
                  {t('common.delete')}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {preview ? (
        <Modal title={preview.item.name} onClose={() => setPreview(null)}>
          <p className="p-note small">{t('vault.savedAt', { date: formatDateTime(preview.item.ts, language) })}</p>
          <p className="p-note small mono">
            {t('vault.fingerprint')} (SHA-256): {preview.item.hash}
          </p>
          {preview.item.kind === 'photo' ? (
            <img
              className="saved-photo"
              src={preview.data}
              alt={t('a11y.savedPhoto', { name: preview.item.name })}
            />
          ) : (
            <p className="preview-text">{preview.data}</p>
          )}
          <button type="button" className="p-btn alt" onClick={() => setPreview(null)}>
            {t('common.close')}
          </button>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <Modal title={t('common.delete')} onClose={() => setDeleteTarget(null)}>
          <p>{t('vault.confirmDelete')}</p>
          <label className="p-lab" htmlFor="vault-delete-pin">
            {t('settings.pin')}
          </label>
          <input
            id="vault-delete-pin"
            className="p-in pin-input"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={deletePin}
            onChange={(event) => {
              setDeletePin(event.target.value.replace(/\D/g, '').slice(0, 4));
              setWrongPin(false);
            }}
            autoFocus
          />
          {wrongPin ? <p className="inline-alert error" role="alert">{t('vault.wrongPin')}</p> : null}
          <div className="p-row">
            <button type="button" className="p-btn red" onClick={confirmDelete}>
              {t('common.delete')}
            </button>
            <button type="button" className="p-btn alt" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </button>
          </div>
        </Modal>
      ) : null}
    </SafeScreen>
  );
}

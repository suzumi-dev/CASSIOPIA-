export const LS_KEYS = {
  language: 'bloom_language',
  largeText: 'bloom_large_text',
  tracker: 'bloom_tracker_v1',
  pins: 'bloom_pins_v1',
  contact: 'bloom_contact_v1',
  availability: 'bloom_avail',
  demoPanel: 'bloom_demo_panel',
};

export function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeLS(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* storage may be blocked */
  }
}

/* Encrypted vault/case data is kept in IndexedDB rather than localStorage.
   This is still a demo store, not secure evidence storage. */
const DB_NAME = 'bloom_demo_v1';
const DB_STORE = 'records';
let dbPromise = null;

function openDatabase() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB unavailable'));
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB error'));
  });
  return dbPromise;
}

function transaction(mode, run) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, mode);
        const store = tx.objectStore(DB_STORE);
        let result;
        try {
          result = run(store);
        } catch (error) {
          reject(error);
          return;
        }
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction error'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
      })
  );
}

export async function idbGet(key, fallback = null) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const request = tx.objectStore(DB_STORE).get(key);
      request.onsuccess = () => {
        resolve(request.result === undefined ? fallback : request.result);
      };
      request.onerror = () => resolve(fallback);
      tx.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

export async function idbPut(key, value) {
  try {
    await transaction('readwrite', (store) => store.put(value, key));
    return true;
  } catch {
    return false;
  }
}

export async function idbDelete(key) {
  try {
    await transaction('readwrite', (store) => store.delete(key));
    return true;
  } catch {
    return false;
  }
}

export async function clearDemoData() {
  Object.values(LS_KEYS).forEach((key) => removeLS(key));
  try {
    await idbDelete('vault');
    await idbDelete('case');
  } catch {
    /* ignore */
  }
}

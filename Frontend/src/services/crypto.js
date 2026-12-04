import { LS_KEYS, readLS, writeLS } from './storage.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const PBKDF2_ITERATIONS = 100000;

export const DEFAULT_REAL_PIN = '1234';
export const DEFAULT_DURESS_PIN = '0000';

const toHex = (bytes) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const toBase64 = (bytes) => {
  let binary = '';
  new Uint8Array(bytes).forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

export function randomSalt() {
  return toHex(randomBytes(12));
}

/* Fallback only for browsers without Web Crypto. Demo use only. */
function weakHash(value) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export async function hashPin(pin, salt) {
  if (globalThis.crypto?.subtle) {
    try {
      const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(pin),
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const bits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: encoder.encode(salt),
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        key,
        256
      );
      return toHex(new Uint8Array(bits));
    } catch {
      /* fall through to the weak demo hash */
    }
  }
  return weakHash(salt + ':' + pin);
}

export async function createPinEntry(pin) {
  const salt = randomSalt();
  return { salt, hash: await hashPin(pin, salt) };
}

export async function verifyPin(pin, entry) {
  if (!entry?.salt || !entry?.hash) return false;
  return (await hashPin(pin, entry.salt)) === entry.hash;
}

let pinsPromise = null;

export async function loadPins() {
  if (pinsPromise) return pinsPromise;
  pinsPromise = (async () => {
    const saved = readLS(LS_KEYS.pins, null);
    if (saved?.real?.hash && saved?.duress?.hash) return saved;
    const pins = {
      real: await createPinEntry(DEFAULT_REAL_PIN),
      duress: await createPinEntry(DEFAULT_DURESS_PIN),
    };
    writeLS(LS_KEYS.pins, pins);
    return pins;
  })();
  return pinsPromise;
}

export async function savePins(realPin, duressPin) {
  const pins = {
    real: await createPinEntry(realPin),
    duress: await createPinEntry(duressPin),
  };
  writeLS(LS_KEYS.pins, pins);
  pinsPromise = Promise.resolve(pins);
  return pins;
}

export function forgetPins() {
  pinsPromise = null;
}

async function deriveAesKey(pin, salt) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto is not available in this browser.');
  }
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin || ''),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function sealText(pin, text) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveAesKey(pin, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(text)
  );
  return {
    salt: toBase64(salt),
    iv: toBase64(iv),
    ct: toBase64(cipher),
  };
}

export async function unsealText(pin, sealed) {
  if (!sealed?.salt || !sealed?.iv || !sealed?.ct) {
    throw new Error('Missing encrypted data.');
  }
  const salt = fromBase64(sealed.salt);
  const iv = fromBase64(sealed.iv);
  const key = await deriveAesKey(pin, salt);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    fromBase64(sealed.ct)
  );
  return decoder.decode(plain);
}

export async function sha256Hex(text) {
  if (!globalThis.crypto?.subtle) return weakHash(text);
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return toHex(new Uint8Array(digest));
}

export function newCaseCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  const part = (offset) =>
    Array.from(bytes.slice(offset, offset + 4), (byte) => alphabet[byte % alphabet.length]).join('');
  return 'BL-' + part(0) + '-' + part(4);
}

export function randomAnonymousCode() {
  const bytes = randomBytes(3);
  const number = 100 + ((bytes[0] * 3) % 900);
  const letterA = String.fromCharCode(65 + (bytes[1] % 26));
  const letterB = String.fromCharCode(65 + (bytes[2] % 26));
  return '#GZ-' + number + '-' + letterA + letterB;
}

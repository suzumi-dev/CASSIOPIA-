/* Bloom service worker: app-shell caching only.
   No survivor content, AI replies, location or map tiles are cached here. */
'use strict';

const CACHE_NAME = 'bloom-shell-v2';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

/* Vite writes hashed asset names, so discover them from the built index.html.
   This makes the app usable offline after the first successful online visit. */
async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const urls = new Set(APP_SHELL);

  try {
    const response = await fetch('/index.html', { cache: 'reload' });
    if (response && response.ok) {
      const html = await response.clone().text();
      const matches = html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g);
      for (const match of matches) urls.add(match[1]);
      await cache.put('/index.html', response.clone());
      await cache.put('/', response.clone());
    }
  } catch {
    /* The shell URLs below are still attempted. */
  }

  await Promise.all(
    [...urls].map(async (url) => {
      try {
        await cache.add(url);
      } catch {
        /* Ignore a single failed asset; online use still works. */
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept cross-origin requests (map tiles, AI backend).
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});

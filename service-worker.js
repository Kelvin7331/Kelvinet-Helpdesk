/* Kelvinet Smart IT Helpdesk — PWA service worker
 * Cache only the public application shell and static third-party libraries.
 * Never cache Firebase user data, Firestore/API responses, AI requests or email submissions.
 */
'use strict';

const SW_VERSION = 'kelvinet-helpdesk-pwa-v2.1';
const APP_CACHE = `${SW_VERSION}-app`;
const CDN_CACHE = `${SW_VERSION}-cdn`;

const APP_SHELL = [
  '/',
  '/index.html',
  '/reset-password.html',
  '/reset-password.js',
  '/chatbot.css',
  '/chatbot.js',
  '/kb-seed.js',
  '/kb-engine.js',
  '/founder-profile.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
  '/icons/apple-touch-icon.png',
  '/logo.png'
];

const STATIC_CDN_HOSTS = new Set([
  'www.gstatic.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net'
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    // Install the worker even if an optional asset is absent; cache what is available.
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(new Request(path, { cache: 'reload' }));
        if (response.ok && response.type !== 'opaque') await cache.put(path, response);
      } catch (error) {
        console.warn('[Kelvinet PWA] Could not precache:', path, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name =>
      (name.startsWith('kelvinet-helpdesk-pwa-') && name !== APP_CACHE && name !== CDN_CACHE)
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheName, fallbackPath) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type !== 'opaque') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackPath) {
      const fallback = await cache.match(fallbackPath);
      if (fallback) return fallback;
    }
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CDN_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && response.type !== 'opaque') {
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Explicitly leave authentication, database, storage, AI and email traffic network-only.
  if (
    url.hostname === 'firestore.googleapis.com' ||
    url.hostname === 'identitytoolkit.googleapis.com' ||
    url.hostname === 'securetoken.googleapis.com' ||
    url.hostname === 'firebaseapp.com' ||
    url.hostname.endsWith('.firebaseapp.com') ||
    url.hostname === 'googleapis.com' ||
    url.hostname.endsWith('.googleapis.com') ||
    url.hostname.endsWith('.workers.dev') ||
    url.hostname.includes('emailjs')
  ) return;

  if (url.origin !== self.location.origin) {
    if (STATIC_CDN_HOSTS.has(url.hostname)) {
      event.respondWith(cacheFirst(request).catch(() => Response.error()));
    }
    return;
  }

  // Do not intercept non-application endpoints or Firebase-related routes.
  const path = url.pathname;
  const isShellAsset = APP_SHELL.includes(path) || path === '/';
  if (!isShellAsset && request.mode !== 'navigate') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, APP_CACHE, '/index.html'));
    return;
  }

  event.respondWith(networkFirst(request, APP_CACHE));
});
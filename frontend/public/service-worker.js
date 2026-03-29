/* eslint-disable no-undef */
// Custom service worker for AgriTerai (InjectManifest via vite-plugin-pwa)
// - Precaching is handled by Workbox injectManifest
// - Adds Background Sync for offline queue flush

import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { BackgroundSyncPlugin } from 'workbox-background-sync';

// Drop old precache entries so we never keep serving index.html that references removed CSS/JS hashes
cleanupOutdatedCaches();

// self.__WB_MANIFEST is injected at build time
precacheAndRoute(self.__WB_MANIFEST || []);

// Cache OpenWeather
registerRoute(
  ({ url }) => url.origin === 'https://api.openweathermap.org' && url.pathname.startsWith('/data/2.5/'),
  new StaleWhileRevalidate({
    cacheName: 'weather-api-cache',
    plugins: [new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 })],
  })
);

// Cache internal API GETs
registerRoute(
  ({ url, request }) => request.method === 'GET' && url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'internal-api-cache',
    plugins: [new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 })],
  })
);

// Background Sync for queued writes
// The client will enqueue to /api/sync/queue endpoint when offline (we’ll implement the app-side queue).
const bgSync = new BackgroundSyncPlugin('agri-bg-sync', {
  maxRetentionTime: 24 * 60, // minutes
});

registerRoute(
  ({ url, request }) =>
    url.pathname.startsWith('/api/') &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method),
  new NetworkFirst({
    cacheName: 'api-write-queue',
    networkTimeoutSeconds: 10,
    plugins: [bgSync],
  }),
  'POST'
);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});


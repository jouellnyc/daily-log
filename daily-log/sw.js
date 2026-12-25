/**
 * Service worker: keeps a copy of the app's files so it opens and works with no connection.
 * Files are fetched from the network when it is available (so updates show up straight away)
 * and from the cache when it isn't. Requests to /api/ are never cached or touched.
 *
 * The block between the GENERATED markers is rewritten by `python3 tools/update_sw.py`
 * (`npm run build:sw`); the test suite fails if it is out of date.
 */

// BEGIN GENERATED
const VERSION = '97cc0848d1';
const FILES = [
  './',
  'css/calendar.css',
  'css/components.css',
  'css/history.css',
  'css/layout.css',
  'css/mobility.css',
  'css/workout.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/config/app.js',
  'js/config/mobility.js',
  'js/config/workout-items.js',
  'js/core/api.js',
  'js/core/dom.js',
  'js/core/events.js',
  'js/core/mode-banner.js',
  'js/core/state.js',
  'js/core/toast.js',
  'js/core/utils.js',
  'js/history/actions.js',
  'js/history/calendar.js',
  'js/history/controls.js',
  'js/history/data-tools.js',
  'js/history/list.js',
  'js/integrations/wildman.js',
  'js/log-day.js',
  'js/main.js',
  'js/mobility/checklist.js',
  'js/model/date-range.js',
  'js/model/entry.js',
  'js/pwa.js',
  'js/workout/catalog.js',
  'js/workout/chips.js',
  'js/workout/formatting.js',
  'js/workout/last-log.js',
  'js/workout/legend.js',
  'js/workout/loggers/hold.js',
  'js/workout/loggers/index.js',
  'js/workout/loggers/lift.js',
  'js/workout/loggers/sets.js',
  'js/workout/loggers/ui.js',
  'js/workout/quicklog.js',
  'manifest.webmanifest',
];
// END GENERATED

const CACHE = `daily-log-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('daily-log-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined))
      )
  );
});

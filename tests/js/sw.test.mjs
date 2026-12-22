import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { APP_DIR } from '../helpers/app.mjs';

/** Runs sw.js against a fake service-worker scope with an in-memory Cache Storage. */
function loadWorker({ online = true, files = {} } = {}) {
  const stores = new Map();
  const listeners = {};
  const cache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      addAll: async (urls) => urls.forEach(u => store.set(new URL(u, 'https://x.test/daily-log/').href, { ok: true, body: files[u] ?? `file:${u}` })),
      put: async (req, res) => store.set(req.url, res),
      match: async (req) => store.get(typeof req === 'string' ? new URL(req, 'https://x.test/daily-log/').href : req.url),
    };
  };
  const caches = {
    open: async (name) => cache(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (req) => {
      for (const store of stores.values()) {
        const key = typeof req === 'string' ? new URL(req, 'https://x.test/daily-log/').href : req.url.split('?')[0];
        if (store.has(key)) return store.get(key);
      }
      return undefined;
    },
  };
  const self = {
    location: { origin: 'https://x.test' },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  const network = { online, requests: [] };
  const fetch = async (req) => {
    network.requests.push(req.url);
    if (!network.online) throw new TypeError('offline');
    return { ok: true, body: `net:${req.url}`, clone() { return this; } };
  };
  vm.runInNewContext(readFileSync(`${APP_DIR}/sw.js`, 'utf8'), { self, caches, fetch, URL, Promise });
  const run = async (type, extra = {}) => {
    let pending;
    listeners[type]({ waitUntil: (p) => { pending = p; }, respondWith: (p) => { pending = p; }, ...extra });
    return pending;
  };
  const request = (url, over = {}) => ({ url: `https://x.test${url}`, method: 'GET', mode: 'cors', ...over });
  return { stores, caches, network, run, request, listeners };
}

test('install pre-caches the app shell', async () => {
  const sw = loadWorker();
  await sw.run('install');
  const [name] = sw.stores.keys();
  assert.match(name, /^daily-log-[0-9a-f]{10}$/);
  const cached = [...sw.stores.get(name).keys()].map(u => new URL(u).pathname);
  assert.ok(cached.includes('/daily-log/index.html'));
  assert.ok(cached.includes('/daily-log/js/main.js'));
});

test('activate removes caches from older versions only', async () => {
  const sw = loadWorker();
  await sw.run('install');
  await sw.caches.open('daily-log-oldversion');
  await sw.caches.open('something-else');
  await sw.run('activate');
  const names = [...sw.stores.keys()];
  assert.ok(!names.includes('daily-log-oldversion'));
  assert.ok(names.includes('something-else'));
  assert.equal(names.filter(n => n.startsWith('daily-log-')).length, 1);
});

test('online: files come from the network and refresh the cache', async () => {
  const sw = loadWorker();
  await sw.run('install');
  const res = await sw.run('fetch', { request: sw.request('/daily-log/js/main.js') });
  assert.equal(res.body, 'net:https://x.test/daily-log/js/main.js');
});

test('offline: files and navigations come from the cache', async () => {
  const sw = loadWorker();
  await sw.run('install');
  sw.network.online = false;
  const js = await sw.run('fetch', { request: sw.request('/daily-log/js/main.js') });
  assert.equal(js.body, 'file:js/main.js');
  const page = await sw.run('fetch', { request: sw.request('/daily-log/?utm=1', { mode: 'navigate' }) });
  assert.equal(page.body, 'file:./');
});

test('the API and other origins are never intercepted', async () => {
  const sw = loadWorker();
  await sw.run('install');
  let handled = false;
  const evt = (request) => sw.listeners.fetch({ request, respondWith: () => { handled = true; } });
  evt(sw.request('/daily-log/api/entries'));
  evt(sw.request('/daily-log/api/entries', { method: 'POST' }));
  evt({ url: 'https://other.test/x.js', method: 'GET', mode: 'cors' });
  assert.equal(handled, false);
});

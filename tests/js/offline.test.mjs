import test from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from '../helpers/app.mjs';
import { driver } from '../helpers/driver.mjs';

const KEY = 'daily-log:entries:v1';
const banner = (app) => app.document.getElementById('wl-mode');

test('with the server up there is no banner and nothing is kept on the device', async () => {
  const app = await loadApp();
  await driver(app).chip('Cardio');
  await driver(app).click('#wl-save');
  assert.equal(banner(app).style.display, 'none');
  assert.equal(app.localStorage.getItem(KEY), null);
  assert.equal(app.posts.length, 1);
});

test('with no connection the app saves on the device and says so', async () => {
  const app = await loadApp({ serverUp: false });
  const ui = driver(app);
  assert.equal(banner(app).style.display, 'block');
  assert.match(banner(app).textContent, /saved on this device only/);

  await ui.chip('Cardio');
  await ui.type('#wl-notes', 'on holiday');
  await ui.click('#wl-save');

  const saved = JSON.parse(app.localStorage.getItem(KEY));
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0].tags, ['Cardio']);
  assert.deepEqual(saved[0].noteItems, ['on holiday']);
  assert.equal(app.posts.length, 0);
});

test('reopening offline brings the saved days back', async () => {
  const first = await loadApp({ serverUp: false });
  await driver(first).chip('Cardio');
  await driver(first).click('#wl-save');

  const second = await loadApp({ serverUp: false, storage: { [KEY]: first.localStorage.getItem(KEY) } });
  assert.equal(second.document.querySelectorAll('.wl-entry').length, 1);
  assert.match(second.document.querySelector('.wl-body').textContent, /Cardio/);
});

test('a static host that has no API (404) also falls back to the device', async () => {
  const app = await loadApp({ entriesStatus: 404 });
  assert.equal(banner(app).style.display, 'block');
});

test('back at home the server copy is used again', async () => {
  const app = await loadApp({ storage: { [KEY]: JSON.stringify([{ id: 'x', date: '2026-01-01', createdAt: '2026-01-01T00:00:00Z', tags: ['Old'], mobility: {} }]) } });
  assert.equal(banner(app).style.display, 'none');
  assert.equal(app.document.querySelectorAll('.wl-entry').length, 0);
});

test('a corrupt device copy does not break start-up', async () => {
  const app = await loadApp({ serverUp: false, storage: { [KEY]: '{not json' } });
  assert.equal(banner(app).style.display, 'block');
  assert.equal(app.document.querySelectorAll('.wl-entry').length, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from '../helpers/app.mjs';
import { driver } from '../helpers/driver.mjs';

const entry = (date, tag) => ({
  id: `e_${date}`, date, createdAt: `${date}T10:00:00.000Z`, tags: [tag], workoutItems: [], noteItems: [], exercises: [], mobility: {},
});
const ENTRIES = [entry('2026-12-01', 'A'), entry('2026-12-05', 'B'), entry('2026-12-10', 'C'), entry('2026-12-15', 'D')];

/** An app whose JSON downloads are captured instead of navigating. */
async function appWithDownloads() {
  const app = await loadApp({ entries: ENTRIES });
  const { window } = app;
  const downloads = [];
  const blobs = [];
  window.URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:test'; };
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () { downloads.push({ name: this.download, blob: blobs.at(-1) }); };
  const read = (blob) => new Promise((resolve) => {
    const r = new window.FileReader();
    r.onload = () => resolve(JSON.parse(r.result));
    r.readAsText(blob);
  });
  return { app, ui: driver(app), downloads, read, toast: () => app.document.getElementById('wl-toast').textContent };
}

test('export json with no range sends everything', async () => {
  const { ui, downloads, read } = await appWithDownloads();
  await ui.click('#wl-export-all');
  assert.equal(downloads.length, 1);
  assert.match(downloads[0].name, /^daily-log-export-\d{4}-\d\d-\d\d\.json$/);
  assert.equal((await read(downloads[0].blob)).length, 4);
});

test('export json honours the date range (inclusive) and names the file after it', async () => {
  const { ui, downloads, read, toast } = await appWithDownloads();
  await ui.type('#wl-range-from', '2026-12-05');
  await ui.type('#wl-range-to', '2026-12-10');
  assert.equal(ui.text('#wl-export-all'), 'export range (json)');
  assert.equal(ui.text('#wl-range-count'), '2 of 4 entries in range');

  await ui.click('#wl-export-all');
  assert.equal(downloads[0].name, 'daily-log-export-2026-12-05_to_2026-12-10.json');
  assert.deepEqual((await read(downloads[0].blob)).map(e => e.date), ['2026-12-05', '2026-12-10']);
  assert.match(toast(), /exported 2 entries \(2026-12-05 to 2026-12-10\)/);
});

test('an open-ended range works', async () => {
  const { ui, downloads, read } = await appWithDownloads();
  await ui.type('#wl-range-from', '2026-12-10');
  await ui.click('#wl-export-all');
  assert.equal(downloads[0].name, 'daily-log-export-2026-12-10_to_end.json');
  assert.deepEqual((await read(downloads[0].blob)).map(e => e.date), ['2026-12-10', '2026-12-15']);
});

test('copy as text is limited to the range and sorted oldest first', async () => {
  const { app, ui } = await appWithDownloads();
  await ui.type('#wl-range-from', '2026-12-05');
  await ui.type('#wl-range-to', '2026-12-15');
  assert.equal(ui.text('#wl-export'), 'copy range as text');
  await ui.click('#wl-export');
  assert.deepEqual(app.clipboard.at(-1).split('\n'), ['2026-12-05 - B', '2026-12-10 - C', '2026-12-15 - D']);
});

test('a reversed range is refused and an empty one says so', async () => {
  const { ui, downloads, toast } = await appWithDownloads();
  await ui.type('#wl-range-from', '2026-12-10');
  await ui.type('#wl-range-to', '2026-12-01');
  assert.equal(ui.text('#wl-range-count'), 'start is after end');
  await ui.click('#wl-export-all');
  assert.equal(toast(), 'start date is after end date');

  await ui.type('#wl-range-from', '2027-01-01');
  await ui.type('#wl-range-to', '2027-01-31');
  await ui.click('#wl-export-all');
  assert.equal(toast(), 'no entries in that range');
  assert.equal(downloads.length, 0);
});

test('presets fill the dates and clear resets everything', async () => {
  const { ui } = await appWithDownloads();
  await ui.click('[data-range="7"]');
  const from = ui.q('#wl-range-from').value;
  const to = ui.q('#wl-range-to').value;
  assert.match(from, /^\d{4}-\d\d-\d\d$/);
  assert.ok(from < to || from === to);
  assert.equal(Math.round((new Date(to) - new Date(from)) / 86400000), 6);

  await ui.click('[data-range="clear"]');
  assert.equal(ui.q('#wl-range-from').value, '');
  assert.equal(ui.q('#wl-range-to').value, '');
  assert.equal(ui.text('#wl-export-all'), 'export all (json)');
  assert.equal(ui.text('#wl-range-count'), '');
});

test('the count follows the data when entries change', async () => {
  const { ui } = await appWithDownloads();
  await ui.type('#wl-range-from', '2026-12-01');
  assert.equal(ui.text('#wl-range-count'), '4 of 4 entries in range');
  await ui.click('.wl-del');
  assert.equal(ui.text('#wl-range-count'), '3 of 3 entries in range');
});

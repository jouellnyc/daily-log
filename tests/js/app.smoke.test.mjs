import test from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from '../helpers/app.mjs';
import { driver } from '../helpers/driver.mjs';

test('log a workout + mobility day end to end', async () => {
  const app = await loadApp();
  const ui = driver(app);

  await ui.chip('PPcrz');
  await ui.chip('steps:4k');
  await ui.chip('CG: lpd');                       // opens the sets panel
  await ui.click('#wl-ql-add-set');
  await ui.click('#wl-ql-add-set');
  await ui.click('#wl-ql-done');
  await ui.chip('Sand Bag');                      // lift panel: switch to bench press
  await ui.choose('#wl-ql-mode', 'bench press');
  await ui.click('#wl-ql-reps-up');
  await ui.click('#wl-ql-add-set');
  await ui.click('#wl-ql-done');
  await ui.type('#wl-notes', 'felt strong');
  await ui.click('[data-key="asian_squat"]');
  await ui.type('#mt-notes', 'tight hips');
  await ui.click('#wl-save');

  const [entry] = app.entries();
  assert.deepEqual(entry.tags, ['PPcrz', 'steps:4k']);
  assert.deepEqual(entry.workoutItems, ['2x8 lpd, Sand Bag 4@50 bench press']);
  assert.deepEqual(entry.noteItems, ['felt strong']);
  assert.equal(entry.mobility.asian_squat, true);
  assert.deepEqual(entry.mobilityNoteItems, ['tight hips']);
  assert.deepEqual(entry.exercises.map(e => e.tag), ['CG: lpd', 'Sand Bag']);
});

test('history shows tags | workout | mobility | notes, notes last and green', async () => {
  const app = await loadApp({
    entries: [{
      id: 'e1', date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z',
      tags: ['Cardio'], workoutItems: ['3x12 lpd'], noteItems: ['felt strong'],
      mobility: { asian_squat: true }, mobilityNoteItems: ['tight hips'], exercises: [],
    }],
  });
  const body = app.document.querySelector('.wl-body');
  // Commas between chips are drawn by CSS, so they are not in the text.
  const sections = body.textContent.replace(/×/g, '').split(' | ');
  assert.deepEqual(sections.slice(0, 3), ['Cardio', '3x12 lpd', '10-Minute Asian Squat']);
  assert.equal(sections.length, 4);
  const notes = [...body.querySelectorAll('.wl-notetext')].map(el => el.textContent.replace('×', ''));
  assert.deepEqual(notes, ['felt strong', 'tight hips']);
  assert.ok(body.lastElementChild.querySelector('.wl-notetext'), 'notes are the last section');
});

test('deleting a note chip persists the change', async () => {
  const app = await loadApp({
    entries: [{ id: 'e1', date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', tags: [], noteItems: ['a', 'b'], exercises: [], mobility: {} }],
  });
  await driver(app).click('.wl-notetext .wl-note-del');
  assert.deepEqual(app.entries()[0].noteItems, ['b']);
});

test('a second save on the same day merges into the entry', async () => {
  const app = await loadApp();
  const ui = driver(app);
  await ui.chip('Cardio'); await ui.click('#wl-save');
  await ui.type('#wl-notes', 'later'); await ui.click('#wl-save');
  assert.equal(app.entries().length, 1);
  assert.deepEqual(app.entries()[0].noteItems, ['later']);
});

test('saving an empty form logs nothing', async () => {
  const app = await loadApp();
  await driver(app).click('#wl-save');
  assert.equal(app.posts.length, 0);
  assert.equal(app.document.querySelector('#wl-toast').textContent, 'nothing to log');
});

test('the shipped example data loads and renders every day', async () => {
  const { readFileSync } = await import('node:fs');
  const { APP_DIR } = await import('../helpers/app.mjs');
  const entries = JSON.parse(readFileSync(`${APP_DIR}/daily-log-data.example.json`, 'utf8'));
  const app = await loadApp({ entries });
  assert.equal(app.document.querySelectorAll('.wl-entry').length, entries.length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEntry, formatTags, getMobilityNoteItems, getNoteItems, latestEntryForDate, mergeIntoEntry, mergeTags,
} from '../../daily-log/js/model/entry.js';

const draft = (over = {}) => ({
  date: '2026-12-15', tags: [], workoutText: '', notes: '', exercises: [], mobility: {}, mobilityNotes: '', ...over,
});

test('legacy flat notes still read as one item', () => {
  assert.deepEqual(getNoteItems({ notes: 'old note' }), ['old note']);
  assert.deepEqual(getNoteItems({ noteItems: ['a', 'b'] }), ['a', 'b']);
  assert.deepEqual(getMobilityNoteItems({ mobilityNotes: 'tight' }), ['tight']);
  assert.deepEqual(getNoteItems({}), []);
});

test('formatTags groups Caton Gym lifts', () => {
  assert.equal(formatTags(['CG: rr', 'Cardio', 'CG: lpd']), 'CG: rr, lpd, Cardio');
  assert.equal(formatTags([]), '');
});

test('mergeTags sums step chips and de-duplicates the rest', () => {
  assert.deepEqual(mergeTags(['PPcrz', 'steps:2k'], ['PPcrz', 'steps:4k', 'Cardio']), ['PPcrz', 'Cardio', 'steps:6k']);
});

test('createEntry splits workout text from notes', () => {
  const e = createEntry(draft({ tags: ['Cardio'], workoutText: '3x12 lpd', notes: 'felt strong', mobilityNotes: '   ' }));
  assert.equal(e.date, '2026-12-15');
  assert.deepEqual(e.workoutItems, ['3x12 lpd']);
  assert.deepEqual(e.noteItems, ['felt strong']);
  assert.deepEqual(e.mobilityNoteItems, []);
  assert.match(e.id, /^e_/);
});

test('a second session accumulates; mobility is overwritten', () => {
  const e = createEntry(draft({ workoutText: '3x12 lpd', notes: 'one', mobility: { a: true } }));
  mergeIntoEntry(e, draft({ workoutText: 'Ring PU 5', notes: 'two', mobility: { a: false, b: true }, mobilityNotes: 'tight' }));
  assert.deepEqual(e.workoutItems, ['3x12 lpd', 'Ring PU 5']);
  assert.deepEqual(e.noteItems, ['one', 'two']);
  assert.deepEqual(e.mobility, { a: false, b: true });
  assert.deepEqual(e.mobilityNoteItems, ['tight']);
});

test('merging upgrades a legacy entry and drops its flat fields', () => {
  const e = { id: 'x', date: '2026-12-15', tags: [], notes: 'legacy', mobilityNotes: 'old', createdAt: 'a' };
  mergeIntoEntry(e, draft({ notes: 'new' }));
  assert.deepEqual(e.noteItems, ['legacy', 'new']);
  assert.deepEqual(e.mobilityNoteItems, ['old']);
  assert.equal('notes' in e, false);
  assert.equal('mobilityNotes' in e, false);
});

test('latestEntryForDate picks the newest save', () => {
  const rows = [
    { id: 1, date: 'd', createdAt: '2026-01-01T00:00:00Z' },
    { id: 2, date: 'd', createdAt: '2026-01-02T00:00:00Z' },
    { id: 3, date: 'other', createdAt: '2026-01-03T00:00:00Z' },
  ];
  assert.equal(latestEntryForDate(rows, 'd').id, 2);
  assert.equal(latestEntryForDate(rows, 'nope'), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { entriesInRange, exportFileName, isReversed, presetRange, rangeLabel } from '../../daily-log/js/model/date-range.js';

const rows = ['2026-11-30', '2026-12-01', '2026-12-15', '2026-12-31'].map(date => ({ date }));
const dates = (list) => list.map(e => e.date);

test('range bounds are inclusive and either end may be open', () => {
  assert.deepEqual(dates(entriesInRange(rows, '2026-12-01', '2026-12-15')), ['2026-12-01', '2026-12-15']);
  assert.deepEqual(dates(entriesInRange(rows, '2026-12-15', '')), ['2026-12-15', '2026-12-31']);
  assert.deepEqual(dates(entriesInRange(rows, '', '2026-12-01')), ['2026-11-30', '2026-12-01']);
  assert.equal(entriesInRange(rows, '', '').length, 4);
  assert.equal(entriesInRange(rows, '2027-01-01', '').length, 0);
});

test('a single-day range works', () => {
  assert.deepEqual(dates(entriesInRange(rows, '2026-12-15', '2026-12-15')), ['2026-12-15']);
});

test('reversed ranges are detected, open ones are not', () => {
  assert.equal(isReversed('2026-12-10', '2026-12-01'), true);
  assert.equal(isReversed('2026-12-01', '2026-12-01'), false);
  assert.equal(isReversed('2026-12-10', ''), false);
  assert.equal(isReversed('', ''), false);
});

test('presets are relative to today, across month and year ends', () => {
  assert.deepEqual(presetRange('7', '2026-12-15'), { from: '2026-12-09', to: '2026-12-15' });
  assert.deepEqual(presetRange('30', '2026-12-15'), { from: '2026-11-16', to: '2026-12-15' });
  assert.deepEqual(presetRange('7', '2027-01-03'), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(presetRange('30', '2028-03-01'), { from: '2028-02-01', to: '2028-03-01' }); // leap year: Mar 1 + 29 days of Feb
  assert.deepEqual(presetRange('month', '2026-12-15'), { from: '2026-12-01', to: '2026-12-15' });
  assert.deepEqual(presetRange('clear', '2026-12-15'), { from: '', to: '' });
  assert.throws(() => presetRange('bogus', '2026-12-15'), /unknown range preset/);
});

test('labels and file names', () => {
  assert.equal(rangeLabel('2026-12-01', '2026-12-15'), '2026-12-01 to 2026-12-15');
  assert.equal(rangeLabel('2026-12-01', ''), 'from 2026-12-01');
  assert.equal(rangeLabel('', '2026-12-15'), 'up to 2026-12-15');
  assert.equal(rangeLabel('', ''), '');
  assert.equal(exportFileName('', '', '2026-12-20'), 'daily-log-export-2026-12-20.json');
  assert.equal(exportFileName('2026-12-01', '2026-12-15', 'x'), 'daily-log-export-2026-12-01_to_2026-12-15.json');
  assert.equal(exportFileName('2026-12-01', '', 'x'), 'daily-log-export-2026-12-01_to_end.json');
  assert.equal(exportFileName('', '2026-12-15', 'x'), 'daily-log-export-start_to_2026-12-15.json');
});

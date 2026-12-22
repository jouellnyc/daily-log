import test from 'node:test';
import assert from 'node:assert/strict';
import { MOBILITY_ITEMS } from '../../daily-log/js/config/mobility.js';
import { validateCatalog } from '../../daily-log/js/workout/catalog.js';
import { LOGGERS } from '../../daily-log/js/workout/loggers/index.js';

test('shipped workout config is valid', () => {
  assert.deepEqual(validateCatalog(), []);
});

test('validateCatalog explains mistakes', () => {
  const problems = validateCatalog([
    { tag: 'A', log: 'sets' },
    { tag: 'A' },
    { tag: 'B', log: 'nope' },
    { tag: 'C', log: 'lift' },
  ]);
  assert.equal(problems.length, 3);
  assert.match(problems[0], /duplicate workout tag "A"/);
  assert.match(problems[1], /unknown log type "nope"/);
  assert.match(problems[2], /needs a non-empty variants list/);
});

test('mobility keys are unique and space-free', () => {
  const keys = MOBILITY_ITEMS.map(i => i.key);
  assert.equal(new Set(keys).size, keys.length);
  keys.forEach(k => assert.match(k, /^\S+$/));
});

test('every logger implements the panel interface', () => {
  for (const logger of Object.values(LOGGERS)) {
    for (const fn of ['seed', 'render', 'bind', 'makeSet']) {
      assert.equal(typeof logger[fn], 'function', `${logger.id}.${fn}`);
    }
    assert.equal(typeof logger.timed, 'boolean', `${logger.id}.timed`);
    assert.equal(typeof logger.seedOnOpen, 'boolean', `${logger.id}.seedOnOpen`);
  }
});

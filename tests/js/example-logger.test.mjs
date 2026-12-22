import test from 'node:test';
import assert from 'node:assert/strict';
import { durationLogger } from '../../docs/examples/duration-logger.js';
import { LOGGERS } from '../../daily-log/js/workout/loggers/index.js';
import { formatExerciseSets } from '../../daily-log/js/workout/formatting.js';
import { newQuickLogState } from '../../daily-log/js/core/state.js';
import { validateCatalog } from '../../daily-log/js/workout/catalog.js';

test('the documented example logger follows the interface and plugs into the formatter', () => {
  const ql = newQuickLogState();
  const item = { tag: 'Plank', log: 'duration', defaultSecs: 60 };

  durationLogger.seed(ql, [], false, item);
  assert.equal(ql.secs, 60);
  assert.match(durationLogger.render(ql, item), /wl-ql-secs-val/);

  const first = durationLogger.makeSet(ql, item);
  ql.secs = 45;
  const second = durationLogger.makeSet(ql, item);
  assert.equal(formatExerciseSets('Plank', [first, second]), 'Plank 60s/45s');

  durationLogger.seed(ql, [second], true, item);
  assert.equal(ql.secs, 45);

  assert.deepEqual(validateCatalog([item], { ...LOGGERS, duration: durationLogger }), []);
});

/**
 * Example quick-log panel: a single timed set (a plank, a dead hang, a wall sit).
 *
 * To use it:
 *   1. copy this file to daily-log/js/workout/loggers/duration.js and change the import
 *      below to './ui.js'
 *   2. register it in daily-log/js/workout/loggers/index.js:
 *        import { durationLogger } from './duration.js';
 *        [setsLogger, holdLogger, liftLogger, durationLogger]
 *   3. add a chip in daily-log/js/config/workout-items.js:
 *        { tag: 'Plank', desc: 'Front plank', log: 'duration', step: 15, defaultSecs: 60 }
 *
 * It stores sets as { kind: 'duration', secs }, which the shared formatter already prints
 * as "Plank 45s/60s" (any set with `secs` is treated as a timed set).
 */
import { bindStepper, secsStepperHtml } from '../../daily-log/js/workout/loggers/ui.js';

export const durationLogger = {
  id: 'duration',
  timed: true,        // sets carry `secs`, so "last time" only matches other timed sets
  seedOnOpen: true,   // pre-fill the panel from last time when it opens

  /** Pre-fill from a list of sets: the most recent one wins, else the item's default. */
  seed(ql, sets, inSession, item) {
    const last = [...sets].reverse().find(s => s.secs !== undefined);
    ql.secs = last ? last.secs : (item.defaultSecs || 60);
  },

  /** The fields. Element ids must be the ones the ui.js helpers produce (wl-ql-<key>-...). */
  render(ql) {
    return `<div class="wl-ql-steppers">${secsStepperHtml(ql)}</div>`;
  },

  /** Wire the fields. ctx = { ql, item, rerender }. */
  bind(ctx) {
    bindStepper(ctx, 'secs', { prop: 'secs', step: ctx.item.step || 15, min: 1, parse: v => parseInt(v, 10) });
  },

  /** What "add set" appends. */
  makeSet(ql) {
    return { kind: 'duration', secs: ql.secs };
  },
};

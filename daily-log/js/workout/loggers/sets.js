/**
 * 'sets' logger: reps + weight. The default for gym lifts.
 *   { tag: 'CG: bench', desc: '...', log: 'sets' }
 */
import { WEIGHT_STEP } from '../../config/app.js';
import { roundHalf } from '../../core/utils.js';
import { bindStepper, repsStepperHtml, weightStepperHtml } from './ui.js';

export const setsLogger = {
  id: 'sets',
  /** Produces timed sets (secs)? Decides which past sets count as "last time". */
  timed: false,
  /** Seed the panel from last time's sets when it opens (otherwise only on "use last"). */
  seedOnOpen: false,

  /** Pre-fill the panel from a list of sets (the last one wins). */
  seed(ql, sets) {
    const last = sets[sets.length - 1];
    if (last) { ql.reps = last.reps; ql.weight = last.weight; }
  },

  /** HTML for the input fields. */
  render(ql) {
    return `
      <div class="wl-ql-steppers">
        ${repsStepperHtml(ql)}
        ${weightStepperHtml(ql, 'weight')}
      </div>`;
  },

  /** Wire the fields rendered above. ctx = { ql, item, rerender }. */
  bind(ctx) {
    bindStepper(ctx, 'reps', { prop: 'reps', step: 1, min: 1 });
    bindStepper(ctx, 'wt', { prop: 'weight', step: WEIGHT_STEP, round: roundHalf, parse: parseFloat });
  },

  /** The set object that "add set" appends. */
  makeSet(ql) {
    return { reps: ql.reps, weight: ql.weight };
  },
};

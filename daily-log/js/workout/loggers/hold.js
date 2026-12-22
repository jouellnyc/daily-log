/**
 * 'hold' logger: timed holds, either a carry (reps / weights / time) or a distance
 * hold (reps / time / distance or stance). Built for Monkee Grips.
 */
import { round1 } from '../../core/utils.js';
import { holdKindOf } from '../formatting.js';
import { bindPresets, bindStepper, bindText, repsStepperHtml, secsStepperHtml, stepperHtml, numInput, textFieldHtml } from './ui.js';

export const holdLogger = {
  id: 'hold',
  timed: true,
  seedOnOpen: true,

  /**
   * Start from the last set's type, time and reps; the last carry set supplies the
   * weights. With no sets, fall back to the item's defaults.
   */
  seed(ql, sets, inSession, item) {
    const timed = sets.filter(x => x.secs !== undefined);
    const last = timed[timed.length - 1];
    const lastCarry = [...timed].reverse().find(x => holdKindOf(x) === 'carry');
    const lastDist = [...timed].reverse().find(x => holdKindOf(x) === 'distance');
    const defW = item.defaultWeight !== undefined ? item.defaultWeight : 10;
    ql.secs = last ? last.secs : (item.defaultSecs || 30);
    ql.reps = last && last.reps !== undefined ? last.reps : (item.defaultReps || 5);
    ql.kind = last ? holdKindOf(last) : 'carry';
    ql.weight = lastCarry ? (lastCarry.weight || 0) : defW;
    ql.weight2 = lastCarry ? (lastCarry.weight2 > 0 ? lastCarry.weight2 : null) : defW;
    ql.dist = (inSession && lastDist) ? (lastDist.dist || lastDist.note || '') : '';
  },

  render(ql) {
    const w1 = stepperHtml(ql.weight2 !== null ? 'weight 1 (lb)' : 'weight (lb)', 'wt', numInput('wt', ql.weight, 'decimal'));
    const w2 = ql.weight2 !== null
      ? stepperHtml('weight 2 (lb) <button type="button" class="wl-ql-x" id="wl-ql-wt2-rm" title="remove 2nd weight (same weight both sides)">&times;</button>',
                    'wt2', numInput('wt2', ql.weight2, 'decimal'))
      : `<div class="wl-ql-field"><label>&nbsp;</label><button type="button" class="wl-btn" id="wl-ql-wt2-add">+ 2nd weight</button></div>`;
    const carry = ql.kind === 'carry';
    return `
      <div class="wl-ql-field wl-ql-full">
        <label>type</label>
        <select class="wl-ql-select" id="wl-ql-kind">
          <option value="carry"${carry ? ' selected' : ''}>carry — reps / weights / time</option>
          <option value="distance"${!carry ? ' selected' : ''}>distance — reps / time / distance</option>
        </select>
      </div>
      <div class="wl-ql-steppers">
        ${repsStepperHtml(ql)}
        ${carry ? w1 + w2 + secsStepperHtml(ql) : secsStepperHtml(ql)}
      </div>
      ${carry && ql.weight2 !== null ? '<div class="wl-ql-hint">odd carry — two weights. Use the × to drop the 2nd if both sides are the same.</div>' : ''}
      ${!carry ? textFieldHtml('distance / stance', 'wl-ql-dist-val', ql.dist, 'standing, leaning back...') : ''}
      <div class="wl-ql-presets" id="wl-ql-presets"></div>`;
  },

  bind(ctx) {
    const { ql, item, rerender } = ctx;
    const wStep = item.weightStep || 1;
    document.getElementById('wl-ql-kind').onchange = (e) => { ql.kind = e.target.value; rerender(); };
    bindStepper(ctx, 'reps', { prop: 'reps', step: 1, min: 1 });
    bindStepper(ctx, 'secs', { prop: 'secs', step: item.step || 5, min: 1, parse: v => parseInt(v, 10) });

    let presets = [];
    if (ql.kind === 'carry') {
      bindStepper(ctx, 'wt', { prop: 'weight', step: wStep, round: round1, parse: parseFloat });
      if (ql.weight2 !== null) {
        bindStepper(ctx, 'wt2', { prop: 'weight2', step: wStep, round: round1, parse: parseFloat });
        document.getElementById('wl-ql-wt2-rm').onclick = () => { ql.weight2 = null; rerender(); };
      } else {
        document.getElementById('wl-ql-wt2-add').onclick = () => { ql.weight2 = ql.weight; rerender(); };
      }
    } else {
      bindText('wl-ql-dist-val', ql, 'dist');
      presets = item.distances || [];
    }
    bindPresets(ctx, presets);
  },

  makeSet(ql) {
    const set = { kind: ql.kind, reps: ql.reps, secs: ql.secs };
    if (ql.kind === 'carry') {
      set.weight = ql.weight;
      if (ql.weight2 !== null && ql.weight2 > 0) set.weight2 = ql.weight2;
    } else if (ql.dist.trim()) {
      set.dist = ql.dist.trim();
    }
    return set;
  },
};

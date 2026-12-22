/**
 * 'lift' logger: pick a named variant from a dropdown, then log it.
 * Variants listed in the item's `weightVariants` log reps + weight (bench press);
 * every other variant logs reps + time + weight + distance + carry minutes.
 */
import { WEIGHT_STEP } from '../../config/app.js';
import { escapeAttr, escapeHtml, roundHalf } from '../../core/utils.js';
import { bindPresets, bindStepper, bindText, repsStepperHtml, secsStepperHtml, textFieldHtml, weightStepperHtml } from './ui.js';

const isWeightVariant = (item, mode) => (item.weightVariants || []).includes(mode);

export const liftLogger = {
  id: 'lift',
  timed: true,
  seedOnOpen: true,

  /** The last set picks the variant and reps; time/distance come from the last timed set. */
  seed(ql, sets, inSession, item) {
    const timed = sets.filter(x => x.secs !== undefined);
    const last = timed[timed.length - 1];
    const lastAny = sets[sets.length - 1];
    const lastW = [...sets].reverse().find(x => x.weight !== undefined);
    const variants = item.variants || [];
    ql.secs = last ? last.secs : (item.defaultSecs || 30);
    ql.reps = lastAny && lastAny.reps !== undefined ? lastAny.reps : (item.defaultReps || 3);
    ql.mode = lastAny && lastAny.mode && variants.includes(lastAny.mode) ? lastAny.mode : (variants[0] || '');
    ql.weight = lastW ? (lastW.weight || 0) : (item.defaultWeight !== undefined ? item.defaultWeight : 50);
    ql.dist = (inSession && last) ? (last.dist || '') : '';
    ql.carryMin = (inSession && last && last.carryMin !== undefined) ? String(last.carryMin) : String(item.defaultCarryMin || 12);
    ql.rest = (inSession && last) ? (last.rest || '') : '';
  },

  render(ql, item) {
    const restField = textFieldHtml('rest time note', 'wl-ql-rest-val', ql.rest, 'e.g. 2 min between sets');
    const select = `
      <div class="wl-ql-field wl-ql-full">
        <label>lift</label>
        <select class="wl-ql-select" id="wl-ql-mode">
          ${(item.variants || [])
            .map(v => `<option value="${escapeAttr(v)}"${v === ql.mode ? ' selected' : ''}>${escapeHtml(v)}</option>`).join('')}
        </select>
      </div>`;
    if (isWeightVariant(item, ql.mode)) {
      return `${select}
      <div class="wl-ql-steppers">
        ${repsStepperHtml(ql)}
        ${weightStepperHtml(ql)}
      </div>
      ${restField}`;
    }
    return `${select}
      <div class="wl-ql-steppers">
        ${repsStepperHtml(ql)}
        ${secsStepperHtml(ql)}
        ${weightStepperHtml(ql)}
      </div>
      ${textFieldHtml('distance', 'wl-ql-dist-val', ql.dist, 'e.g. living room and back, 40 ft...')}
      <div class="wl-ql-presets" id="wl-ql-presets"></div>
      ${textFieldHtml('carry total time (min)', 'wl-ql-carrymin-val', ql.carryMin, 'e.g. 5', 'number',
        ' inputmode="decimal" step="0.5" min="0"')}
      ${restField}`;
  },

  bind(ctx) {
    const { ql, item, rerender } = ctx;
    document.getElementById('wl-ql-mode').onchange = (e) => { ql.mode = e.target.value; rerender(); };
    bindStepper(ctx, 'reps', { prop: 'reps', step: 1, min: 1 });
    bindStepper(ctx, 'wt', { prop: 'weight', step: WEIGHT_STEP, round: roundHalf, parse: parseFloat });
    bindText('wl-ql-rest-val', ql, 'rest');
    if (isWeightVariant(item, ql.mode)) return;
    bindStepper(ctx, 'secs', { prop: 'secs', step: item.step || 5, min: 1, parse: v => parseInt(v, 10) });
    bindText('wl-ql-dist-val', ql, 'dist');
    bindPresets(ctx, item.distances || []);
    bindText('wl-ql-carrymin-val', ql, 'carryMin');
  },

  makeSet(ql, item) {
    if (isWeightVariant(item, ql.mode)) {
      const set = { kind: 'lift', mode: ql.mode, reps: ql.reps, weight: ql.weight };
      if (ql.rest.trim()) set.rest = ql.rest.trim();
      return set;
    }
    const set = { kind: 'lift', mode: ql.mode, reps: ql.reps, secs: ql.secs };
    if (ql.weight > 0) set.weight = ql.weight;
    if (ql.dist.trim()) set.dist = ql.dist.trim();
    const cm = parseFloat(ql.carryMin);
    if (!isNaN(cm) && cm > 0) set.carryMin = cm;
    if (ql.rest.trim()) set.rest = ql.rest.trim();
    return set;
  },
};

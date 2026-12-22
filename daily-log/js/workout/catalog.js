/**
 * Everything derived from config/workout-items.js. Edit the config, not this file.
 * Misconfigured items fail loudly in the console instead of silently misbehaving.
 */
import { WORKOUT_ITEMS } from '../config/workout-items.js';
import { STEP_CHIPS } from '../config/app.js';
import { LOGGERS } from './loggers/index.js';

export { WORKOUT_ITEMS };

/** Chip order on the page: your items, then the step-count chips. */
export const CHIP_TAGS = [...WORKOUT_ITEMS.map(i => i.tag), ...STEP_CHIPS.map(n => `steps:${n}k`)];
export const ITEM_BY_TAG = new Map(WORKOUT_ITEMS.map(i => [i.tag, i]));
/** Tags whose chip opens a quick-log panel. */
export const EXERCISE_TAGS = new Set(WORKOUT_ITEMS.filter(i => i.log).map(i => i.tag));

/** Returns a list of human-readable problems in the workout config (empty = fine). */
export function validateCatalog(items = WORKOUT_ITEMS, loggers = LOGGERS) {
  const problems = [];
  const seen = new Set();
  items.forEach((item, i) => {
    if (!item.tag) problems.push(`workout item #${i + 1} has no tag`);
    if (seen.has(item.tag)) problems.push(`duplicate workout tag "${item.tag}"`);
    seen.add(item.tag);
    if (item.log && !loggers[item.log]) {
      problems.push(`"${item.tag}": unknown log type "${item.log}" (known: ${Object.keys(loggers).join(', ')})`);
    }
    if (item.log === 'lift' && !(item.variants || []).length) {
      problems.push(`"${item.tag}": a 'lift' item needs a non-empty variants list`);
    }
  });
  return problems;
}

validateCatalog().forEach(p => console.error('[workout-items]', p));

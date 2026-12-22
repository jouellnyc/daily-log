import { state } from '../core/state.js';
import { isHoldSets } from './formatting.js';
import { ITEM_BY_TAG } from './catalog.js';
import { loggerFor } from './loggers/index.js';

/**
 * The most recent structured sets logged for a tag, across all entries. Only matches sets
 * of the same family the tag logs now (timed vs reps/weight), so a chip that changed log
 * type doesn't pre-fill the panel with the wrong kind of set.
 */
export function findLastExerciseLog(tag) {
  const logger = loggerFor(ITEM_BY_TAG.get(tag));
  const wantTimed = !!(logger && logger.timed);
  const sameKind = ex => ex.tag === tag && isHoldSets(ex.sets) === wantTimed;
  const withTag = state.entries
    .filter(e => e.exercises && e.exercises.some(sameKind))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (a.createdAt < b.createdAt ? 1 : -1)));
  if (!withTag.length) return null;
  const match = withTag[0].exercises.find(sameKind);
  return match ? match.sets : null;
}

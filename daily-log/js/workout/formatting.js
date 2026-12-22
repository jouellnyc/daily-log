/**
 * Turning stored sets into text. Pure functions, no DOM.
 *
 * Which shape a set has decides how it prints, so old data keeps displaying whatever
 * panel produced it:
 *   { reps, weight }                 -> "8@30"
 *   { secs, reps, weight, ... }      -> "5x30s@10"  (timed holds)
 *   { kind: 'lift', mode, ... }      -> "8@50 bench press" / "3x30s press to lap@50"
 */

/** 'CG: rr' -> 'rr', 'CG:DBp' -> 'DBp', 'Ring PU' -> 'Ring PU' */
export function shortLabel(tag) {
  const m = tag.match(/^CG:\s*(.*)$/i);
  return m ? m[1].trim() : tag;
}

/** True for timed / lift sets (anything that isn't a plain reps + weight set). */
export function isHoldSets(sets) {
  return !!sets && sets.some(s => s.secs !== undefined || s.kind === 'lift');
}

/** Monkee Grip type of a stored set: carry/weighted -> 'carry', everything else 'distance'. */
export function holdKindOf(s) {
  return (s.kind === 'carry' || s.kind === 'weighted') ? 'carry' : 'distance';
}

/**
 * One set as text. Older holds still read fine: "30s@45", "30s 50%", "30s@wide".
 */
export function setText(s) {
  if (s.secs !== undefined) {
    let t = s.reps !== undefined ? `${s.reps}x${s.secs}s` : `${s.secs}s`;
    if (s.mode) t += ` ${s.mode}`;
    if (s.carryMin > 0) t += ` carry ${s.carryMin}min`;
    if (s.weight > 0 || s.weight2 > 0) t += `@${s.weight || 0}` + (s.weight2 > 0 ? `+${s.weight2} (odd carry)` : '');
    else if (s.kind === 'hang') t += ` ${s.pct}%`;
    else if (!s.kind && s.pos) t += `@${s.pos}`;
    const where = s.dist || s.note;
    if (where) t += ` (${where})`;
    if (s.rest) t += ` rest: ${s.rest}`;
    return t;
  }
  if (s.kind === 'lift') {            // weighted lift variant (bench press): reps@weight
    let t = s.weight > 0 ? `${s.reps}@${s.weight}` : `${s.reps}`;
    if (s.mode) t += ` ${s.mode}`;
    if (s.rest) t += ` rest: ${s.rest}`;
    return t;
  }
  return s.weight > 0 ? `${s.reps}@${s.weight}` : `${s.reps}`;
}

/**
 * A sets array as compact shorthand:
 *   uniform reps, no weight -> "3x12 lpd"
 *   any weight present      -> "rr 8@30/8@40/8@40"
 *   timed / lift sets       -> "Monkee Grip 5x30s@10+14.4 (odd carry)/5x30s (leaning back)"
 */
export function formatExerciseSets(tag, sets) {
  if (!sets || !sets.length) return '';
  const label = shortLabel(tag);
  if (isHoldSets(sets)) return `${label} ${sets.map(setText).join('/')}`;
  const allSameReps = sets.every(s => s.reps === sets[0].reps);
  const anyWeight = sets.some(s => s.weight > 0);
  if (!anyWeight && allSameReps) {
    return `${sets.length}x${sets[0].reps} ${label}`;
  }
  return `${label} ${sets.map(setText).join('/')}`;
}

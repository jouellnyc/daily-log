/**
 * The entry model: pure functions over plain objects, no DOM. One entry is one day:
 *
 *   {
 *     id, date: 'YYYY-MM-DD', createdAt,
 *     tags:              ['PPcrz', 'steps:6k', ...]   plain chips (white in the log)
 *     workoutItems:      ['3x12 lpd', ...]            workout text (white)
 *     exercises:         [{ tag, sets: [...] }]       structured sets, used for "last time"
 *     mobility:          { asian_squat: true, ... }   checklist (white)
 *     noteItems:         ['felt strong', ...]         workout notes (green)
 *     mobilityNoteItems: ['tight hips', ...]          mobility notes (green)
 *   }
 *
 * Entries saved by older versions have a flat `notes` / `mobilityNotes` string instead of
 * the *Items arrays; the getters below read both.
 */
import { uid } from '../core/utils.js';

export function getNoteItems(entry) {
  if (entry.noteItems) return entry.noteItems;
  return entry.notes ? [entry.notes] : [];
}

export function getWorkoutItems(entry) {
  return entry.workoutItems || [];
}

export function getMobilityNoteItems(entry) {
  if (entry.mobilityNoteItems) return entry.mobilityNoteItems;
  return entry.mobilityNotes ? [entry.mobilityNotes] : [];
}

/** ['CG: rr', 'CG: lpd', 'Cardio'] -> 'CG: rr, lpd, Cardio' */
export function formatTags(tags) {
  if (!tags || !tags.length) return '';
  const cgParts = [];
  const other = [];
  tags.forEach(t => {
    const m = t.match(/^CG:\s*(.*)$/i);
    if (m) cgParts.push(m[1].trim());
    else other.push(t);
  });
  const result = [];
  if (cgParts.length) result.push('CG: ' + cgParts.join(', '));
  result.push(...other);
  return result.join(', ');
}

/** Combines tag lists, summing steps:Nk chips into one (steps:2k + steps:4k -> steps:6k). */
export function mergeTags(existingTags, newTags) {
  let stepsSum = 0;
  const nonSteps = new Set();
  [...(existingTags || []), ...newTags].forEach(t => {
    const m = t.match(/^steps:(\d+)k$/i);
    if (m) stepsSum += Number(m[1]);
    else nonSteps.add(t);
  });
  const merged = [...nonSteps];
  if (stepsSum > 0) merged.push(`steps:${stepsSum}k`);
  return merged;
}

/**
 * What the user entered in the form, as plain data:
 *   { date, tags, workoutText, notes, exercises, mobility, mobilityNotes }
 */
export function createEntry(draft, now = new Date()) {
  return {
    id: uid(),
    date: draft.date,
    tags: draft.tags,
    workoutItems: draft.workoutText ? [draft.workoutText] : [],
    noteItems: draft.notes ? [draft.notes] : [],
    exercises: draft.exercises,
    mobility: draft.mobility,
    mobilityNoteItems: draft.mobilityNotes.trim() ? [draft.mobilityNotes] : [],
    createdAt: now.toISOString(),
  };
}

/**
 * Adds a second session to a day that already has an entry. Workout facets accumulate;
 * the mobility checklist is a snapshot, so it is overwritten with its current state.
 */
export function mergeIntoEntry(existing, draft, now = new Date()) {
  existing.tags = mergeTags(existing.tags, draft.tags);
  existing.noteItems = getNoteItems(existing);
  if (draft.notes) existing.noteItems.push(draft.notes);
  existing.workoutItems = getWorkoutItems(existing);
  if (draft.workoutText) existing.workoutItems.push(draft.workoutText);
  delete existing.notes;
  existing.exercises = [...(existing.exercises || []), ...draft.exercises];
  existing.mobility = draft.mobility;
  existing.mobilityNoteItems = getMobilityNoteItems(existing);
  if (draft.mobilityNotes.trim()) existing.mobilityNoteItems.push(draft.mobilityNotes);
  delete existing.mobilityNotes;
  existing.createdAt = now.toISOString();
  return existing;
}

export function findEntriesForDate(entries, date) {
  return entries.filter(e => e.date === date);
}

/** The most recently saved entry for a date, or null. */
export function latestEntryForDate(entries, date) {
  const rows = findEntriesForDate(entries, date).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return rows[0] || null;
}

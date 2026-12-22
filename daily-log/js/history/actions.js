/** Edits to saved entries. Each persists, then announces the change (see core/events.js). */
import { persist } from '../core/api.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';
import { toast } from '../core/toast.js';
import { getMobilityNoteItems, getNoteItems, getWorkoutItems } from '../model/entry.js';

export async function deleteEntry(id) {
  state.entries = state.entries.filter(e => e.id !== id);
  await persist();
  emit(EVENTS.ENTRIES_CHANGED);
  emit(EVENTS.MOBILITY_REFRESH);
}

export async function deleteMobilityItem(entryId, key) {
  const entry = state.entries.find(e => e.id === entryId);
  if (!entry || !entry.mobility) return;
  entry.mobility[key] = false;
  await persist();
  emit(EVENTS.ENTRIES_CHANGED);
  if (entry.date === state.selectedDate) emit(EVENTS.MOBILITY_REFRESH);
  toast('mobility item deleted');
}

/**
 * Removes one chip of text from an entry.
 * kind: 'workoutitem' (white workout text), 'workout' (green note), 'mobility' (green note)
 */
export async function deleteNoteItem(entryId, kind, idx) {
  const entry = state.entries.find(e => e.id === entryId);
  if (!entry) return;
  if (kind === 'workoutitem') {
    const items = getWorkoutItems(entry);
    items.splice(idx, 1);
    entry.workoutItems = items;
  } else if (kind === 'workout') {
    const items = getNoteItems(entry);
    items.splice(idx, 1);
    entry.noteItems = items;
  } else {
    const items = getMobilityNoteItems(entry);
    items.splice(idx, 1);
    entry.mobilityNoteItems = items;
  }
  await persist();
  emit(EVENTS.ENTRIES_CHANGED);
  if (entry.date === state.selectedDate) emit(EVENTS.MOBILITY_REFRESH);
  toast('note deleted');
}

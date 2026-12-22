/** "log it" and "clear": turning the form into an entry, and resetting the form. */
import { $, els } from './core/dom.js';
import { persist } from './core/api.js';
import { emit, EVENTS } from './core/events.js';
import { state } from './core/state.js';
import { toast } from './core/toast.js';
import { fmtDate, todayISO } from './core/utils.js';
import { RECENT_ENTRY_COUNT } from './config/app.js';
import { createEntry, latestEntryForDate, mergeIntoEntry } from './model/entry.js';
import { collectMobilityState, mobilityNames, renderMobilityForDate } from './mobility/checklist.js';
import { formatExerciseSets } from './workout/formatting.js';
import { closeQuickLog, commitQuickLog } from './workout/quicklog.js';
import { setHistoryRange } from './history/controls.js';

/** Empties the workout side of the form (chips, queued sets, notes). */
function resetWorkoutDraft() {
  els.notes.value = '';
  state.activeChips = new Set();
  state.stepsTotalK = 0;
  state.pendingExercises = [];
  closeQuickLog();
}

export async function saveDay() {
  // If a quick-log panel is still open with unsaved sets, fold them in rather than losing them.
  if (state.ql.tag) commitQuickLog();

  const date = state.selectedDate || todayISO();
  const tags = [...state.activeChips];
  if (state.stepsTotalK > 0) tags.push(`steps:${state.stepsTotalK}k`);

  // Queued sets become the same shorthand you'd type by hand ("3x12 lpd", "rr 30/40/40").
  const queued = state.pendingExercises.filter(e => e.sets.length);
  const draft = {
    date,
    tags,
    workoutText: queued.map(e => formatExerciseSets(e.tag, e.sets)).join(', '),   // white in the log
    notes: els.notes.value.trim(),                                               // green in the log
    exercises: queued.map(e => ({ tag: e.tag, sets: e.sets.map(s => ({ ...s })) })),
    mobility: collectMobilityState(),
    mobilityNotes: els.mtNotes.value,
  };
  const mobilityAnyDone = Object.values(draft.mobility).some(Boolean);
  if (!draft.notes && !draft.workoutText && !tags.length && !mobilityAnyDone && !draft.mobilityNotes.trim()) {
    toast('nothing to log');
    return;
  }

  // A second session on the same day merges into that day's entry.
  const existing = latestEntryForDate(state.entries, date);
  if (existing) mergeIntoEntry(existing, draft);
  else state.entries.push(createEntry(draft));

  await persist();

  // Saving a day that is older than the "recent" window would be invisible; widen the view.
  const recency = [...state.entries].sort((x, y) => (x.date !== y.date ? (x.date < y.date ? 1 : -1) : 0));
  if (recency.findIndex(e => e.date === date) >= RECENT_ENTRY_COUNT && !state.showAllHistory) {
    setHistoryRange(true);
  }
  resetWorkoutDraft();
  els.mtNotes.value = '';
  emit(EVENTS.ENTRIES_CHANGED);
  const checked = mobilityNames(draft.mobility);
  const suffix = checked.length ? ` · mobility: ${checked.join(', ')}` : '';
  toast(`${existing ? 'added to' : 'logged'} ${fmtDate(date)}${suffix}`);
}

export function clearDraft() {
  resetWorkoutDraft();
  renderMobilityForDate(state.selectedDate);
}

export function initLogDay() {
  $('wl-save').onclick = saveDay;
  $('wl-clear').onclick = clearDraft;
}

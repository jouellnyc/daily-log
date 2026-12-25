/** Copy-as-text and JSON export (both optionally limited to a date range), import and delete-all. */
import { $ } from '../core/dom.js';
import { persist } from '../core/api.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';
import { toast } from '../core/toast.js';
import { todayISO, uid } from '../core/utils.js';
import { emptyMobility } from '../mobility/checklist.js';
import { entriesInRange, exportFileName, isReversed, presetRange, rangeLabel } from '../model/date-range.js';
import { formatTags, getNoteItems, getWorkoutItems } from '../model/entry.js';

/** Both date inputs; empty means "no limit". */
function readRange() {
  return { from: $('wl-range-from').value, to: $('wl-range-to').value };
}

/** The entries to export: those inside the chosen range (all of them if none is set). Null = bad range. */
function entriesToExport() {
  const { from, to } = readRange();
  if (isReversed(from, to)) { toast('start date is after end date'); return null; }
  return entriesInRange(state.entries, from, to);
}

/** Keeps the export buttons and the "N entries" note in step with the range and the data. */
export function refreshRangeSummary() {
  const { from, to } = readRange();
  const limited = !!(from || to);
  $('wl-export').textContent = limited ? 'copy range as text' : 'copy as text';
  $('wl-export-all').textContent = limited ? 'export range (json)' : 'export all (json)';
  $('wl-range-count').textContent = isReversed(from, to)
    ? 'start is after end'
    : limited ? `${entriesInRange(state.entries, from, to).length} of ${state.entries.length} entries in range` : '';
}

function exportText() {
  const rows = entriesToExport();
  if (!rows) return;
  if (!rows.length) { toast('no entries in that range'); return; }
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? -1 : 1));
  const lines = sorted.map(e => {
    const parts = [
      e.tags && e.tags.length ? formatTags(e.tags) : '',
      getWorkoutItems(e).join(', '),
      getNoteItems(e).join(', '),
    ].filter(Boolean);
    return `${e.date} - ${parts.join(' | ')}`;
  });
  navigator.clipboard.writeText(lines.join('\n')).then(() => toast('copied to clipboard'))
    .catch(() => toast('copy failed'));
}

function exportJson() {
  const rows = entriesToExport();
  if (!rows) return;
  if (!rows.length) { toast(state.entries.length ? 'no entries in that range' : 'nothing to export'); return; }
  const { from, to } = readRange();
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportFileName(from, to, todayISO());
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  const label = rangeLabel(from, to);
  toast(`exported ${rows.length} entries${label ? ` (${label})` : ''}`);
}

const dedupeKey = (date, notes, tags) => date + '||' + notes.join(',') + '||' + (tags || []).join(',');

/** Adds entries from an exported file, skipping ones that look identical to existing ones. */
async function importJson(file) {
  try {
    const incoming = JSON.parse(await file.text());
    if (!Array.isArray(incoming)) throw new Error('not an array');
    const seen = new Set(state.entries.map(en => dedupeKey(en.date, getNoteItems(en), en.tags)));
    let added = 0;
    incoming.forEach(item => {
      if (!item || !item.date) return;
      const noteItems = item.noteItems || (item.notes ? [item.notes] : []);
      const key = dedupeKey(item.date, noteItems, item.tags);
      if (seen.has(key)) return;
      seen.add(key);
      state.entries.push({
        id: item.id || uid(),
        date: item.date,
        tags: item.tags || [],
        workoutItems: item.workoutItems || [],
        noteItems,
        exercises: item.exercises || [],
        mobility: item.mobility || emptyMobility(),
        mobilityNoteItems: item.mobilityNoteItems || (item.mobilityNotes ? [item.mobilityNotes] : []),
        createdAt: item.createdAt || new Date().toISOString(),
      });
      added++;
    });
    if (added) {
      await persist();
      emit(EVENTS.ENTRIES_CHANGED);
      emit(EVENTS.MOBILITY_REFRESH);
      toast(`imported ${added} entr${added === 1 ? 'y' : 'ies'}`);
    } else {
      toast('nothing new to import');
    }
  } catch (err) {
    toast('invalid file');
  }
}

/** Two-tap confirmation: first tap arms the button, second tap deletes. */
async function clearAll() {
  if (!state.entries.length) return;
  const btn = $('wl-clear-all');
  if (btn.dataset.confirm !== 'yes') {
    btn.dataset.confirm = 'yes';
    btn.textContent = 'sure?';
    setTimeout(() => { btn.dataset.confirm = ''; btn.textContent = 'delete all'; }, 2500);
    return;
  }
  state.entries = [];
  await persist();
  emit(EVENTS.ENTRIES_CHANGED);
  emit(EVENTS.MOBILITY_REFRESH);
  btn.dataset.confirm = '';
  btn.textContent = 'delete all';
  toast('all entries cleared');
}

export function initDataTools() {
  $('wl-range-from').addEventListener('input', refreshRangeSummary);
  $('wl-range-to').addEventListener('input', refreshRangeSummary);
  document.querySelectorAll('#wl-range [data-range]').forEach(btn => {
    btn.onclick = () => {
      const { from, to } = presetRange(btn.dataset.range, todayISO());
      $('wl-range-from').value = from;
      $('wl-range-to').value = to;
      refreshRangeSummary();
    };
  });
  $('wl-export').onclick = exportText;
  $('wl-export-all').onclick = exportJson;
  $('wl-import-all').onclick = () => $('wl-import-all-file').click();
  $('wl-import-all-file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    await importJson(file);
    e.target.value = '';
  };
  $('wl-clear-all').onclick = clearAll;
}

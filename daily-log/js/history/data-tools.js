/** Copy-as-text, JSON export / import and delete-all. */
import { $ } from '../core/dom.js';
import { persist } from '../core/api.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';
import { toast } from '../core/toast.js';
import { todayISO, uid } from '../core/utils.js';
import { emptyMobility } from '../mobility/checklist.js';
import { formatTags, getNoteItems, getWorkoutItems } from '../model/entry.js';

function exportText() {
  const sorted = [...state.entries].sort((a, b) => (a.date < b.date ? -1 : 1));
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
  if (!state.entries.length) { toast('nothing to export'); return; }
  const blob = new Blob([JSON.stringify(state.entries, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-log-export-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(`exported ${state.entries.length} entries`);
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

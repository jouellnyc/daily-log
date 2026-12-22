/**
 * The history list and the streak line.
 *
 * One row per entry, laid out as:   tags | workout items | mobility items | notes
 * Workout and mobility text is white; notes (workout + mobility) are green and always last.
 */
import { els } from '../core/dom.js';
import { state } from '../core/state.js';
import { toast } from '../core/toast.js';
import { escapeHtml, fmtDate, fmtTime, todayISO } from '../core/utils.js';
import { RECENT_ENTRY_COUNT } from '../config/app.js';
import { MOBILITY_ITEMS } from '../config/mobility.js';
import { formatTags, getMobilityNoteItems, getNoteItems, getWorkoutItems } from '../model/entry.js';
import { syntheticWildmanEntries, wildmanBadgeHtml } from '../integrations/wildman.js';
import { selectDate } from './calendar.js';
import { deleteEntry, deleteMobilityItem, deleteNoteItem } from './actions.js';

const SEP = '<span class="wl-sep"> | </span>';

/** Newest first, by date then by save time. */
function byRecency(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.createdAt < b.createdAt ? 1 : -1;
}

/**
 * Chips of deletable text.
 * kind: 'workoutitem' (white), 'workout' (green note), 'mobility' (green note)
 */
function textChipsHtml(items, kind) {
  const cls = kind === 'workoutitem' ? '' : ' wl-notetext';
  const title = kind === 'workoutitem' ? 'delete this workout item' : 'delete this note';
  return items.map((text, i) =>
    `<span class="wl-note-chip${cls}">${escapeHtml(text)}<button type="button" class="wl-note-del" data-kind="${kind}" data-idx="${i}" title="${title}">&times;</button></span>`
  ).join('');
}

function mobilityChipsHtml(entry) {
  const done = MOBILITY_ITEMS.filter(ex => entry.mobility && entry.mobility[ex.key]);
  if (!done.length) return '';
  return `<span>${done.map(ex =>
    `<span class="wl-note-chip">${escapeHtml(ex.label)}<button type="button" class="wl-mt-del" data-key="${ex.key}" title="delete this mobility item">&times;</button></span>`
  ).join('')}</span>`;
}

function entryBodyHtml(entry) {
  const tagStr = entry.tags && entry.tags.length ? formatTags(entry.tags) : '';
  const workoutItems = getWorkoutItems(entry);
  const allNotes = textChipsHtml(getNoteItems(entry), 'workout') + textChipsHtml(getMobilityNoteItems(entry), 'mobility');
  const sections = [
    tagStr ? escapeHtml(tagStr) : '',
    workoutItems.length ? `<span>${textChipsHtml(workoutItems, 'workoutitem')}</span>` : '',
    mobilityChipsHtml(entry),
    allNotes ? `<span>${allNotes}</span>` : '',
  ].filter(Boolean);
  if (sections.length) return sections.join(SEP);
  return entry.synthetic
    ? '<span style="color:var(--ink-dim)">no daily log entry</span>'
    : '<span style="color:var(--ink-dim)">(empty entry)</span>';
}

function buildRow(entry, wildmanShown) {
  const row = document.createElement('div');
  row.className = 'wl-entry';
  const wmHtml = wildmanShown.has(entry.date) ? '' : wildmanBadgeHtml(entry.date);
  wildmanShown.add(entry.date);
  const timeBadge = (entry.date === todayISO() && !entry.synthetic)
    ? `<div class="wl-time">${fmtTime(entry.createdAt)}</div>`
    : '';
  row.innerHTML = `
        <div class="wl-date" title="click to load this day">${fmtDate(entry.date)}</div>
        <div class="wl-body">${wmHtml}${entryBodyHtml(entry)}</div>
        ${timeBadge}
        ${entry.synthetic ? '' : '<button class="wl-del" title="delete entire day">&times;</button>'}
      `;
  row.querySelector('.wl-date').onclick = () => {
    selectDate(entry.date);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`loaded ${fmtDate(entry.date)}`);
  };
  row.querySelectorAll('.wl-note-del').forEach(btn => {
    btn.onclick = () => deleteNoteItem(entry.id, btn.dataset.kind, Number(btn.dataset.idx));
  });
  row.querySelectorAll('.wl-mt-del').forEach(btn => {
    btn.onclick = () => deleteMobilityItem(entry.id, btn.dataset.key);
  });
  const delBtn = row.querySelector('.wl-del');
  if (delBtn) delBtn.onclick = () => deleteEntry(entry.id);
  return row;
}

export function renderList() {
  els.list.innerHTML = '';
  const synth = syntheticWildmanEntries();
  if (!state.entries.length && !synth.length) {
    els.list.innerHTML = '<div class="wl-empty">nothing logged yet</div>';
    if (els.logStats) els.logStats.textContent = '';
    computeStreak();
    return;
  }
  // "Recent" is decided by recency, independent of the newest/oldest display toggle.
  const recent = [...state.entries, ...synth].sort(byRecency);
  const totalCount = recent.length;
  const visible = state.showAllHistory ? recent : recent.slice(0, RECENT_ENTRY_COUNT);

  const dir = state.sortAsc ? -1 : 1;
  const sorted = [...visible].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? dir : -dir;
    return a.createdAt < b.createdAt ? dir : -dir;
  });
  const wildmanShown = new Set(); // show the Wildman badge once per date, on its first row
  sorted.forEach(entry => els.list.appendChild(buildRow(entry, wildmanShown)));
  if (els.logStats) {
    els.logStats.textContent = state.showAllHistory
      ? `showing all ${totalCount} entries`
      : `showing recent ${sorted.length} of ${totalCount} entries`;
  }
  computeStreak();
}

function computeStreak() {
  const entries = state.entries;
  if (!entries.length) { els.streak.innerHTML = ''; return; }
  const dates = [...new Set(entries.map(e => e.date))].sort().reverse();
  let streak = 0;
  let cursor = new Date(todayISO());
  for (const d of dates) {
    const cursorISO = cursor.toISOString().slice(0, 10);
    if (d === cursorISO) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streak === 0) {
      const diffDays = Math.round((new Date(todayISO()) - new Date(d)) / 86400000);
      if (diffDays <= 1) {
        streak = 1;
        cursor = new Date(d);
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  els.streak.innerHTML = `<b>${streak}</b> day streak &middot; <b>${entries.length}</b> entries logged`;
}

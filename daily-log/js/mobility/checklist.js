/** The mobility checklist: a snapshot of the selected day's checked items. */
import { els } from '../core/dom.js';
import { state } from '../core/state.js';
import { escapeHtml } from '../core/utils.js';
import { MOBILITY_ITEMS } from '../config/mobility.js';
import { latestEntryForDate } from '../model/entry.js';

export function emptyMobility() {
  const obj = {};
  MOBILITY_ITEMS.forEach(e => { obj[e.key] = false; });
  return obj;
}

/** Labels of the checked items, in checklist order (used in the "logged" toast). */
export function mobilityNames(mobility) {
  if (!mobility) return [];
  return MOBILITY_ITEMS.filter(ex => mobility[ex.key]).map(ex => ex.label);
}

/** Loads the selected day's mobility state into the checklist and blanks the notes box. */
export function renderMobilityForDate(date) {
  const entry = latestEntryForDate(state.entries, date);
  const checked = entry && entry.mobility ? entry.mobility : emptyMobility();
  // The notes box always starts blank: what you type is ADDED to that day's notes on
  // save; the accumulated text is shown in the history list.
  els.mtNotes.value = '';

  els.mtChecklist.innerHTML = '';
  MOBILITY_ITEMS.forEach(ex => {
    const item = document.createElement('div');
    item.className = 'mt-check-item' + (checked[ex.key] ? ' done' : '');
    item.dataset.key = ex.key;
    item.innerHTML = `
        <input type="checkbox" ${checked[ex.key] ? 'checked' : ''}>
        <span class="mt-check-label">${escapeHtml(ex.label)}</span>
      `;
    const checkbox = item.querySelector('input');
    checkbox.onclick = (e) => e.stopPropagation();
    checkbox.onchange = () => item.classList.toggle('done', checkbox.checked);
    item.onclick = (e) => {
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
        item.classList.toggle('done', checkbox.checked);
      }
    };
    els.mtChecklist.appendChild(item);
  });
}

/** { key: boolean } for every checklist item as currently shown. */
export function collectMobilityState() {
  const result = {};
  els.mtChecklist.querySelectorAll('.mt-check-item').forEach(item => {
    result[item.dataset.key] = item.querySelector('input').checked;
  });
  return result;
}

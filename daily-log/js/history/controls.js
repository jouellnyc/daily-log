/** History toolbar: range (last 30 / all) and sort order. */
import { $ } from '../core/dom.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';

export function setHistoryRange(showAll) {
  state.showAllHistory = showAll;
  $('wl-show-all').classList.toggle('active', showAll);
  $('wl-30days').classList.toggle('active', !showAll);
}

export function initHistoryControls() {
  $('wl-30days').onclick = () => { setHistoryRange(false); emit(EVENTS.ENTRIES_CHANGED); };
  $('wl-show-all').onclick = () => { setHistoryRange(true); emit(EVENTS.ENTRIES_CHANGED); };
  $('wl-sort-toggle').onclick = (e) => {
    state.sortAsc = !state.sortAsc;
    e.target.textContent = state.sortAsc ? 'oldest first' : 'newest first';
    emit(EVENTS.ENTRIES_CHANGED);
  };
}

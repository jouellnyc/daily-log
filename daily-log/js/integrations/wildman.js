/**
 * Optional, read-only link to the Wildman tracker (matched by date). It never writes to
 * /mwildman; it only reads completed days. Disabled when WILDMAN_ENDPOINT is null.
 */
import { WILDMAN_ENDPOINT } from '../config/app.js';
import { $ } from '../core/dom.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';
import { escapeHtml, todayISO } from '../core/utils.js';

export async function loadWildman() {
  if (!WILDMAN_ENDPOINT) return;
  try {
    const res = await fetch(WILDMAN_ENDPOINT);
    const cycles = await res.json();
    const map = {};
    (Array.isArray(cycles) ? cycles : []).forEach((c, ci) => {
      (c.days || []).forEach(d => {
        if (!d.date) return;
        // Checked-off days always count. Dated days that aren't checked off count only
        // once the date has passed (a dated future day is just a plan), flagged as unchecked.
        if (!d.done && d.date > todayISO()) return;
        (map[d.date] = map[d.date] || []).push({ cycleNo: ci + 1, label: c.label || '', week: d.week, day: d.day, done: !!d.done });
      });
    });
    state.wildmanByDate = map;
  } catch (e) {
    state.wildmanByDate = {};
  }
  emit(EVENTS.WILDMAN_CHANGED);
}

export function wildmanBadgeHtml(date) {
  const items = state.wildmanByDate[date];
  if (!items || !items.length) return '';
  return items.map(i =>
    `<span class="wl-wm-badge${i.done ? '' : ' unchecked'}" title="${escapeHtml(i.label)}${i.done ? '' : ' (dated but not checked off in Wildman)'}">Wildman C${i.cycleNo} W${i.week}\u00b7D${i.day}${i.done ? '' : ' ?'}</span>`
  ).join('');
}

/** Wildman days with no daily-log entry still get a row, so the history shows them. */
export function syntheticWildmanEntries() {
  const have = new Set(state.entries.map(e => e.date));
  return Object.keys(state.wildmanByDate)
    .filter(date => !have.has(date))
    .map(date => ({ id: 'wm_' + date, date, synthetic: true, createdAt: date + 'T00:00:00' }));
}

/** Badge under the date picker for the selected day. */
export function renderWildmanForSelected() {
  const el = $('wl-wm-selected');
  if (!el) return;
  const html = wildmanBadgeHtml(state.selectedDate);
  el.innerHTML = html;
  el.style.display = html ? 'block' : 'none';
}

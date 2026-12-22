import { $ } from '../core/dom.js';
import { escapeHtml } from '../core/utils.js';
import { STEP_CHIPS } from '../config/app.js';
import { WORKOUT_ITEMS } from './catalog.js';

/** The sidebar legend: one row per workout item, built from the config. */
export function renderLegend() {
  const el = $('wl-legend-list');
  if (!el) return;
  const rows = WORKOUT_ITEMS.map(i => [i.tag, i.desc || '']);
  rows.push([`steps:${STEP_CHIPS.map(n => n + 'k').join('/')}`, 'Step count for the day']);
  el.innerHTML = rows.map(([t, d]) => `<dt>${escapeHtml(t)}</dt><dd>${escapeHtml(d)}</dd>`).join('');
}

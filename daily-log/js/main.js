/**
 * Composition root. Feature modules announce changes through the event bus (core/events.js);
 * this file decides what redraws in response, binds the static buttons and starts the app.
 *
 *   config/        what you edit: workout chips, mobility items, endpoints
 *   core/          state, events, api, small utilities
 *   model/         the entry data model (pure)
 *   workout/       chips, quick-log panel, set formatting, loggers/ (panel types)
 *   mobility/      the checklist
 *   history/       list, calendar, toolbar, export / import
 *   integrations/  optional Wildman link
 *   pwa.js         service worker registration (offline use)
 */
import { loadEntries } from './core/api.js';
import { renderModeBanner } from './core/mode-banner.js';
import { EVENTS, on } from './core/events.js';
import { state } from './core/state.js';
import { initCalendar, updateDateBtnLabel } from './history/calendar.js';
import { initHistoryControls } from './history/controls.js';
import { initDataTools, refreshRangeSummary } from './history/data-tools.js';
import { renderList } from './history/list.js';
import { loadWildman, renderWildmanForSelected } from './integrations/wildman.js';
import { initLogDay } from './log-day.js';
import { registerServiceWorker } from './pwa.js';
import { renderMobilityForDate } from './mobility/checklist.js';
import { renderChips } from './workout/chips.js';
import { renderLegend } from './workout/legend.js';

// ---- what redraws when ----
on(EVENTS.ENTRIES_CHANGED, renderList);
on(EVENTS.ENTRIES_CHANGED, refreshRangeSummary);
on(EVENTS.MOBILITY_REFRESH, () => renderMobilityForDate(state.selectedDate));
on(EVENTS.DRAFT_CHANGED, renderChips);
on(EVENTS.STORAGE_MODE_CHANGED, renderModeBanner);
on(EVENTS.DATE_CHANGED, () => {
  updateDateBtnLabel();
  renderMobilityForDate(state.selectedDate);
  renderWildmanForSelected();
});
on(EVENTS.WILDMAN_CHANGED, () => {
  renderList();
  renderWildmanForSelected();
});

// ---- static controls ----
initCalendar();
initHistoryControls();
initDataTools();
initLogDay();

// ---- first paint, then data ----
renderLegend();
updateDateBtnLabel();
renderChips();
renderMobilityForDate(state.selectedDate);
loadEntries();
loadWildman();
registerServiceWorker();
// Pick up Wildman days checked off in the other tab when you switch back here.
window.addEventListener('focus', loadWildman);

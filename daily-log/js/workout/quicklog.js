/**
 * The quick-log panel: opens under the chips for one exercise at a time, collects sets
 * through the exercise's logger (see ./loggers), and queues them on state.pendingExercises
 * until the day is saved.
 *
 * Panel life cycle:  openQuickLog(tag) -> renderQuickLog() <-> user edits -> commitQuickLog()
 */
import { els, $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { emit, EVENTS } from '../core/events.js';
import { escapeHtml } from '../core/utils.js';
import { ITEM_BY_TAG } from './catalog.js';
import { formatExerciseSets, setText } from './formatting.js';
import { findLastExerciseLog } from './last-log.js';
import { loggerFor, LOGGERS } from './loggers/index.js';

/** The logger for the open panel. Unknown/legacy tags fall back to plain reps + weight. */
function currentLogger() {
  return loggerFor(ITEM_BY_TAG.get(state.ql.tag)) || LOGGERS.sets;
}

export function openQuickLog(tag) {
  const ql = state.ql;
  ql.tag = tag;
  const existing = state.pendingExercises.find(e => e.tag === tag);
  ql.sets = existing ? existing.sets.map(s => ({ ...s })) : [];
  ql.reps = ql.sets.length ? ql.sets[ql.sets.length - 1].reps : 8;
  ql.weight = ql.sets.length ? ql.sets[ql.sets.length - 1].weight : 0;
  const item = ITEM_BY_TAG.get(tag) || {};
  const logger = loggerFor(item);
  if (logger && logger.seedOnOpen) {
    // Start from this session's sets, else last time's, else the item's defaults.
    const inSession = ql.sets.length > 0;
    logger.seed(ql, inSession ? ql.sets : (findLastExerciseLog(tag) || []), inSession, item);
  }
  emit(EVENTS.DRAFT_CHANGED);
  renderQuickLog();
  els.qlPanel.style.display = 'block';
}

export function closeQuickLog() {
  state.ql.tag = null;
  state.ql.sets = [];
  els.qlPanel.style.display = 'none';
  emit(EVENTS.DRAFT_CHANGED);
}

/** Moves the panel's sets into the pending list (or removes the exercise if there are none). */
export function commitQuickLog() {
  const ql = state.ql;
  if (!ql.tag) return;
  const idx = state.pendingExercises.findIndex(e => e.tag === ql.tag);
  if (ql.sets.length) {
    const entry = { tag: ql.tag, sets: ql.sets.map(s => ({ ...s })) };
    if (idx >= 0) state.pendingExercises[idx] = entry; else state.pendingExercises.push(entry);
  } else if (idx >= 0) {
    state.pendingExercises.splice(idx, 1);
  }
  closeQuickLog();
}

export function renderQuickLog() {
  const ql = state.ql;
  if (!ql.tag) { els.qlPanel.innerHTML = ''; return; }
  const item = ITEM_BY_TAG.get(ql.tag) || {};
  const logger = currentLogger();
  const lastSets = findLastExerciseLog(ql.tag);
  const lastText = lastSets ? formatExerciseSets(ql.tag, lastSets) : null;

  els.qlPanel.innerHTML = `
      <div class="wl-ql-head">
        <div class="wl-ql-title">${escapeHtml(ql.tag)}</div>
        <button type="button" class="wl-ql-close" id="wl-ql-close">&times;</button>
      </div>
      ${lastText ? `<div class="wl-ql-last">last time: ${escapeHtml(lastText)} <button type="button" id="wl-ql-use-last">use last</button></div>` : ''}
      ${logger.render(ql, item)}
      <div class="wl-ql-sets" id="wl-ql-sets"></div>
      <div class="wl-ql-actions">
        <button type="button" class="wl-btn" id="wl-ql-add-set">add set</button>
        <button type="button" class="wl-btn primary" id="wl-ql-done">done</button>
      </div>
    `;

  // Sets entered so far: tap one to remove it.
  const setsEl = $('wl-ql-sets');
  ql.sets.forEach((s, i) => {
    const chip = document.createElement('div');
    chip.className = 'wl-ql-set-chip';
    chip.textContent = setText(s) + ' ✕';
    chip.title = 'remove this set';
    chip.onclick = () => { ql.sets.splice(i, 1); renderQuickLog(); };
    setsEl.appendChild(chip);
  });

  $('wl-ql-close').onclick = closeQuickLog;
  logger.bind({ ql, item, rerender: renderQuickLog });
  $('wl-ql-add-set').onclick = () => {
    ql.sets.push(logger.makeSet(ql, item));
    renderQuickLog();
  };
  $('wl-ql-done').onclick = commitQuickLog;
  if (lastText) {
    $('wl-ql-use-last').onclick = () => {
      ql.sets = lastSets.map(s => ({ ...s }));
      if (ql.sets.length) logger.seed(ql, ql.sets, true, item);
      renderQuickLog();
    };
  }
}

/** The chip row (workout items + step counts) and the list of queued exercises under it. */
import { els } from '../core/dom.js';
import { state } from '../core/state.js';
import { CHIP_TAGS, EXERCISE_TAGS } from './catalog.js';
import { formatExerciseSets } from './formatting.js';
import { closeQuickLog, openQuickLog } from './quicklog.js';

export function renderChips() {
  els.chips.innerHTML = '';
  CHIP_TAGS.forEach(tag => {
    const stepsMatch = tag.match(/^steps:(\d+)k$/i);
    const chip = document.createElement('div');
    chip.textContent = tag;
    if (EXERCISE_TAGS.has(tag)) {
      // Opens / closes this exercise's quick-log panel.
      const hasPending = state.pendingExercises.some(e => e.tag === tag && e.sets.length);
      chip.className = 'wl-chip' + (hasPending ? ' has-pending' : '') + (state.ql.tag === tag ? ' active' : '');
      chip.onclick = () => {
        if (state.ql.tag === tag) closeQuickLog();
        else openQuickLog(tag);
      };
    } else if (stepsMatch) {
      // Each tap adds N thousand steps.
      chip.className = 'wl-chip';
      chip.onclick = () => {
        state.stepsTotalK += Number(stepsMatch[1]);
        renderChips();
      };
    } else {
      // Plain on/off chip.
      chip.className = 'wl-chip' + (state.activeChips.has(tag) ? ' active' : '');
      chip.onclick = () => {
        if (state.activeChips.has(tag)) state.activeChips.delete(tag);
        else state.activeChips.add(tag);
        renderChips();
      };
    }
    els.chips.appendChild(chip);
  });

  if (state.stepsTotalK > 0) {
    const totalChip = document.createElement('div');
    totalChip.className = 'wl-chip active';
    totalChip.textContent = `steps: ${state.stepsTotalK}k ✕`;
    totalChip.title = 'click to reset step count';
    totalChip.onclick = () => {
      state.stepsTotalK = 0;
      renderChips();
    };
    els.chips.appendChild(totalChip);
  }

  renderPendingList();
}

function renderPendingList() {
  els.pendingList.innerHTML = '';
  state.pendingExercises.forEach(ex => {
    if (!ex.sets.length) return;
    const pill = document.createElement('div');
    pill.className = 'wl-pending-pill';
    pill.textContent = formatExerciseSets(ex.tag, ex.sets) + ' ✕';
    pill.title = 'click to edit, or use the ✕ area to remove';
    pill.onclick = () => openQuickLog(ex.tag);
    els.pendingList.appendChild(pill);
  });
}

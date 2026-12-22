import { todayISO } from './utils.js';

/** Fresh state for the quick-log panel. Fields are shared by all loggers; each uses what it needs. */
export function newQuickLogState() {
  return {
    tag: null,        // chip whose panel is open (one at a time), or null
    sets: [],         // sets entered so far in this panel
    reps: 8,
    weight: 0,
    secs: 20,         // timed loggers (hold, lift)
    kind: 'carry',    // hold: 'carry' (reps/weights/time) or 'distance' (reps/time/distance)
    weight2: 10,      // hold: second weight for an odd carry (null = just one weight)
    dist: '',
    mode: '',         // lift: chosen variant
    carryMin: '',     // lift: total carry time in minutes (optional)
    rest: '',         // lift: rest-time note (optional)
  };
}

/** The single mutable application state. Modules import it and mutate properties. */
export const state = {
  entries: [],                  // every saved day-entry (what the server stores)
  storageMode: 'server',        // 'server', or 'local' when the server can't be reached (see core/api.js)
  selectedDate: todayISO(),
  calendar: { year: null, month: null },
  activeChips: new Set(),       // plain on/off chips selected for the entry being built
  stepsTotalK: 0,
  pendingExercises: [],         // [{ tag, sets }] queued for the entry being built
  ql: newQuickLogState(),
  sortAsc: false,
  showAllHistory: false,
  wildmanByDate: {},
};

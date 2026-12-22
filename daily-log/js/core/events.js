/**
 * A tiny synchronous event bus. Feature modules never call each other's render functions;
 * they announce what changed and main.js decides what re-renders. That keeps the import
 * graph one-directional and makes it clear where to hook in a new panel.
 */
export const EVENTS = Object.freeze({
  /** Entries were loaded, saved, edited or deleted -> redraw the history list. */
  ENTRIES_CHANGED: 'entries:changed',
  /** The mobility checklist should be reloaded from the selected day. */
  MOBILITY_REFRESH: 'mobility:refresh',
  /** The workout draft (chips, pending sets, open quick-log) changed -> redraw chips. */
  DRAFT_CHANGED: 'draft:changed',
  /** A different day was picked. */
  DATE_CHANGED: 'date:changed',
  /** Entries are now being stored on the server or on this device (state.storageMode). */
  STORAGE_MODE_CHANGED: 'storage:changed',
  /** Wildman data was (re)loaded. */
  WILDMAN_CHANGED: 'wildman:changed',
});

const handlers = new Map();

export function on(event, fn) {
  if (!handlers.has(event)) handlers.set(event, []);
  handlers.get(event).push(fn);
}

export function emit(event, payload) {
  (handlers.get(event) || []).forEach(fn => fn(payload));
}

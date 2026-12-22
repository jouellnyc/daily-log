/**
 * Where entries live.
 *
 *   server  the normal mode: the list is fetched from / saved to server.py.
 *   local   used when the server can't be reached (on holiday, or when the app is installed
 *           from a static host): the list is kept in this browser's localStorage instead.
 *
 * The mode is decided on every load, so it switches back to `server` by itself when you
 * open the page at home. Local data is moved between the two with "export all" / "import".
 */
import { ENTRIES_ENDPOINT } from '../config/app.js';
import { state } from './state.js';
import { emit, EVENTS } from './events.js';
import { toast } from './toast.js';

export const LOCAL_STORAGE_KEY = 'daily-log:entries:v1';

function readLocal() {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function setMode(mode) {
  const changed = state.storageMode !== mode;
  state.storageMode = mode;
  if (changed || mode === 'local') emit(EVENTS.STORAGE_MODE_CHANGED);
}

/** Loads every entry into state, from the server if it answers, else from this device. */
export async function loadEntries() {
  try {
    const res = await fetch(ENTRIES_ENDPOINT);
    if (!res.ok) throw new Error(`server answered ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error('unexpected response');
    state.entries = list;
    setMode('server');
  } catch (e) {
    state.entries = readLocal();
    setMode('local');
  }
  emit(EVENTS.ENTRIES_CHANGED);
  emit(EVENTS.MOBILITY_REFRESH);
}

/**
 * Saves the complete entries list (it replaces what was stored, which is how edits and
 * deletions are saved): to the server, or to localStorage in local mode.
 */
export async function persist() {
  if (state.storageMode === 'local') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state.entries));
    } catch (e) {
      toast('could not save on this device');
    }
    return;
  }
  try {
    const res = await fetch(ENTRIES_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.entries),
    });
    if (!res.ok) throw new Error('save failed');
  } catch (e) {
    toast('save failed, try again');
  }
}

import { $ } from './dom.js';
import { state } from './state.js';

/** A line under the title when entries are stored on this device instead of the server. */
export function renderModeBanner() {
  const el = $('wl-mode');
  if (!el) return;
  const local = state.storageMode === 'local';
  el.style.display = local ? 'block' : 'none';
  el.textContent = local
    ? 'offline copy: saved on this device only. Use "export all (json)" to back it up or move it home.'
    : '';
}

/** Small pure helpers shared across modules. */

/** Today as YYYY-MM-DD in the user's local timezone. */
export function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function uid() {
  return 'e_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

/** '2026-12-15' -> 'Tue 12/15' */
export function fmtDate(iso) {
  const [y, m, d] = iso.split('-');
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  const wd = dt.toLocaleDateString(undefined, { weekday: 'short' });
  return `${wd} ${m}/${d}`;
}

export function fmtTime(isoTimestamp) {
  const dt = new Date(isoTimestamp);
  return dt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Keeps weight nudges clean when the value came from typed input (32.5 -> 37.5, not 37.500000001). */
export function roundHalf(n) {
  return Math.round(n * 2) / 2;
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** For values inside HTML attributes (a distance like 12" would otherwise break value="..."). */
export function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, '&quot;');
}

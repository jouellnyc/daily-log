/**
 * Date ranges for exporting. Pure functions over YYYY-MM-DD strings (which sort correctly
 * as text), so there are no time-zone surprises. An empty bound means "no limit".
 */

/** Entries whose date is within [from, to], both inclusive. */
export function entriesInRange(entries, from, to) {
  return entries.filter(e => (!from || e.date >= from) && (!to || e.date <= to));
}

/** True when both bounds are set and the start is after the end. */
export function isReversed(from, to) {
  return !!from && !!to && from > to;
}

const pad = n => String(n).padStart(2, '0');

function shiftDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/**
 * One-tap presets, relative to `today` (YYYY-MM-DD):
 *   '7' / '30' / '90'  the last N days including today
 *   'month'            the 1st of this month through today
 *   'clear'            no limits
 */
export function presetRange(name, today) {
  if (name === 'clear') return { from: '', to: '' };
  if (name === 'month') return { from: today.slice(0, 8) + '01', to: today };
  const days = Number(name);
  if (!Number.isInteger(days) || days < 1) throw new Error(`unknown range preset: ${name}`);
  return { from: shiftDays(today, -(days - 1)), to: today };
}

/** '2026-12-01 to 2026-12-15', 'from 2026-12-01', 'up to 2026-12-15', or '' for no limits. */
export function rangeLabel(from, to) {
  if (from && to) return `${from} to ${to}`;
  if (from) return `from ${from}`;
  if (to) return `up to ${to}`;
  return '';
}

/** Export file name: daily-log-export-<today>.json, or ...-<from>_to_<to>.json for a range. */
export function exportFileName(from, to, today) {
  if (!from && !to) return `daily-log-export-${today}.json`;
  return `daily-log-export-${from || 'start'}_to_${to || 'end'}.json`;
}

/**
 * Registry of quick-log panels ("loggers"). A workout item opens the logger named by its
 * `log` field. To add a new panel type, write a module with the same shape as
 * sets.js (id, timed, seedOnOpen, seed, render, bind, makeSet) and add it below.
 */
import { setsLogger } from './sets.js';
import { holdLogger } from './hold.js';
import { liftLogger } from './lift.js';

export const LOGGERS = Object.fromEntries(
  [setsLogger, holdLogger, liftLogger].map(l => [l.id, l])
);

/** The logger for a workout item, or undefined for plain chips. */
export function loggerFor(item) {
  return item && item.log ? LOGGERS[item.log] : undefined;
}

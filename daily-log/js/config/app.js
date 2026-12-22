/**
 * App-wide settings. Nothing here needs touching to add chips or mobility items --
 * see config/workout-items.js and config/mobility.js for that.
 */

/** Where this app's entries live (served by server.py). */
export const ENTRIES_ENDPOINT = '/daily-log/api/entries';

/**
 * Optional read-only link to the Wildman tracker: days it has checked off show up as
 * badges in the history. Set to null to turn the integration off.
 */
export const WILDMAN_ENDPOINT = '/mwildman/api/cycles';

/** Step-count chips: each tap adds N thousand steps to the day. */
export const STEP_CHIPS = [2, 4, 6, 8];

/** Pounds per +/- tap on weight steppers (sets and lift loggers). */
export const WEIGHT_STEP = 5;

/** "last 30 days" in the history view means the 30 most recent entries. */
export const RECENT_ENTRY_COUNT = 30;

/**
 * WORKOUT CHIPS -- add, remove or edit exercises here. One object each, nothing else to touch:
 * the chips, the quick-log panel and the legend are all built from this list.
 *
 * Fields
 *   tag   what shows on the chip and in your history. Don't rename one you've already
 *         logged with, or "last time" lookups stop matching it (see tools/ to migrate).
 *   desc  text shown in the legend.
 *   log   which quick-log panel the chip opens. Omit it for a plain on/off chip.
 *           'sets'  reps + weight                         (e.g. lat pulldown 8 @ 50)
 *           'hold'  timed holds: carry or distance        (e.g. Monkee Grip)
 *           'lift'  pick a variant, then reps/time/...    (e.g. sand bag)
 *         New panel types are plain modules: see js/workout/loggers/ and docs/extending.md.
 *
 * Extra options per log type (all optional)
 *   hold   step (sec per tap, 5)  defaultSecs (30)  defaultReps (5)  weightStep (lb per tap, 1)
 *          defaultWeight (10)     distances: one-tap presets for distance / stance
 *   lift   variants: dropdown choices
 *          weightVariants: the variants that log reps + weight instead of time + distance
 *          step (5)  defaultSecs (30)  defaultReps (3)  defaultWeight (50)  defaultCarryMin (12)
 *          distances: one-tap presets
 *
 * Example -- an overhead press that logs reps + weight:
 *   { tag: 'CG: ohp', desc: 'Caton Gym — overhead press', log: 'sets' },
 */
export const WORKOUT_ITEMS = [
  { tag: 'PPcrz',       desc: "Tom's yellow band door workout" },
  { tag: 'Cardio',      desc: 'General cardio session' },
  { tag: 'Ring PU',     desc: 'Ring pull-ups',              log: 'sets' },
  { tag: 'Ring Dips',   desc: 'Ring dips',                  log: 'sets' },
  { tag: 'CG: lpd',     desc: 'Caton Gym — lat pulldown',   log: 'sets' },
  { tag: 'CG: rr',      desc: 'Caton Gym — ring rows',      log: 'sets' },
  { tag: 'CG: fp',      desc: 'Caton Gym — face pulls',     log: 'sets' },
  { tag: 'CG: dbp',     desc: 'Caton Gym — DB press',       log: 'sets' },
  { tag: 'CG: bench',   desc: 'Caton Gym — bench press',    log: 'sets' },
  { tag: 'CG:DBp',      desc: 'Caton Gym — DB press (alt)', log: 'sets' },
  { tag: 'Push-ups',    desc: 'Push-ups',                   log: 'sets' },
  {
    tag: 'Monkee Grip',
    desc: 'Monkee Grips — carry or distance holds',
    log: 'hold',
    step: 5, defaultSecs: 30, defaultReps: 5, weightStep: 1, defaultWeight: 10,
    distances: ['standing', 'leaning back', 'squatting'],
  },
  {
    tag: 'Sand Bag',
    desc: 'Sand bag — press to lap, stand up, shoulder, carry, bench press',
    log: 'lift',
    variants: [
      'press to lap',
      'press to lap to stand up',
      'press to lap to stand up to shoulder',
      'press to lap to stand up and carry',
      'bench press',
    ],
    weightVariants: ['bench press'],
    step: 5, defaultSecs: 30, defaultReps: 3, defaultWeight: 50,
  },
];

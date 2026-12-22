/**
 * MOBILITY CHECKLIST -- add, remove or reorder items here. One object each.
 *
 *   key    unique id, no spaces. History is stored under it, so once you've logged days
 *          with a key don't change or delete it: old days would stop showing it.
 *   label  the text on the checklist card. Change it any time; saved history is unaffected.
 *
 * Example:  { key: 'wrist_voodoo', label: 'Wrist Voodoo' },
 *
 * Removing a line only hides the item on the checklist; the data stays in your JSON.
 */
export const MOBILITY_ITEMS = [
  { key: 'asian_squat',         label: '10-Minute Asian Squat' },
  { key: 'ss_animal_movements', label: '10-Minute Animal movements' },
  { key: 'isometric_elbow',     label: '10-Minute Isometric Elbow Exercises' },
  { key: 'toe_splice',          label: 'Toe Splice' },
  { key: 'ankle_voodoo',        label: 'Ankle Voodoo' },
  { key: 'ankle_gushua',        label: 'Ankle Gushua' },
  { key: 'elbow_voodoo',        label: 'Elbow Voodoo' },
  { key: 'elbow_gushua',        label: 'Elbow Gushua' },
  { key: 'ring_hangs',          label: 'Ring Hangs' },
  { key: 'fwd_folds',           label: 'Forward Folds' },
  { key: 'slant_board',         label: 'Slant Board' },
  { key: 'couch_stretch',       label: 'Couch Stretch / Press' },
  { key: 'three_leg_positions', label: 'Legs  90/90, WS wipe, lunge, hurdle' },
  { key: 'five_leg_rotations',  label: 'Five Leg Rotations' },
  { key: 'monkee_grip',         label: 'Monkey Grips' },
];

import test from 'node:test';
import assert from 'node:assert/strict';
import { formatExerciseSets, holdKindOf, isHoldSets, setText, shortLabel } from '../../daily-log/js/workout/formatting.js';

test('shortLabel drops the Caton Gym prefix', () => {
  assert.equal(shortLabel('CG: rr'), 'rr');
  assert.equal(shortLabel('CG:DBp'), 'DBp');
  assert.equal(shortLabel('Ring PU'), 'Ring PU');
});

test('plain sets: uniform reps collapse, weights stay explicit', () => {
  assert.equal(formatExerciseSets('CG: lpd', [{ reps: 12, weight: 0 }, { reps: 12, weight: 0 }, { reps: 12, weight: 0 }]), '3x12 lpd');
  assert.equal(formatExerciseSets('CG: rr', [{ reps: 8, weight: 30 }, { reps: 8, weight: 40 }, { reps: 8, weight: 40 }]), 'rr 8@30/8@40/8@40');
  assert.equal(formatExerciseSets('Push-ups', []), '');
});

test('timed holds: carry, odd carry and distance', () => {
  assert.equal(setText({ kind: 'carry', reps: 5, secs: 30, weight: 10 }), '5x30s@10');
  assert.equal(setText({ kind: 'carry', reps: 5, secs: 30, weight: 10, weight2: 14.4 }), '5x30s@10+14.4 (odd carry)');
  assert.equal(setText({ kind: 'distance', reps: 5, secs: 30, dist: 'leaning back' }), '5x30s (leaning back)');
});

test('older hold shapes still read', () => {
  assert.equal(setText({ secs: 30, weight: 45 }), '30s@45');
  assert.equal(setText({ kind: 'hang', secs: 30, pct: 50 }), '30s 50%');
  assert.equal(setText({ secs: 30, pos: 'wide' }), '30s@wide');
});

test('lift sets: timed variant and weighted variant', () => {
  assert.equal(
    setText({ kind: 'lift', mode: 'press to lap', reps: 6, secs: 30, weight: 50, dist: 'living room', carryMin: 12, rest: '30-60 sec' }),
    '6x30s press to lap carry 12min@50 (living room) rest: 30-60 sec');
  assert.equal(setText({ kind: 'lift', mode: 'bench press', reps: 8, weight: 50 }), '8@50 bench press');
  assert.equal(formatExerciseSets('Sand Bag', [{ kind: 'lift', mode: 'bench press', reps: 8, weight: 50 }]), 'Sand Bag 8@50 bench press');
});

test('hold detection is by data shape', () => {
  assert.equal(isHoldSets([{ reps: 8, weight: 10 }]), false);
  assert.equal(isHoldSets([{ secs: 30 }]), true);
  assert.equal(isHoldSets([{ kind: 'lift', reps: 8 }]), true);
  assert.equal(holdKindOf({ kind: 'weighted' }), 'carry');
  assert.equal(holdKindOf({ kind: 'hang' }), 'distance');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewfinderWanted } from '../src/gameplay/viewfinder.js';

test('viewfinder shows near the tripod or in the last 10 s of 1926 only', () => {
  assert.equal(viewfinderWanted({ state: 'PAST', distance: 3, timeLeft: 40 }), true);
  assert.equal(viewfinderWanted({ state: 'PAST', distance: 20, timeLeft: 40 }), false);
  assert.equal(viewfinderWanted({ state: 'PAST', distance: 20, timeLeft: 8 }), true);
  assert.equal(viewfinderWanted({ state: 'PRESENT_CHANGED', distance: 1, timeLeft: 5 }), false);
  assert.equal(viewfinderWanted({ state: 'PAUSED', distance: 1, timeLeft: null }), false);
});

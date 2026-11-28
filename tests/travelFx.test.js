import { test } from 'node:test';
import assert from 'node:assert/strict';
import { travelFx, TRAVEL_OUT, TRAVEL_BACK } from '../src/world/travelFx.js';

test('travel out: charges, swaps under full white, develops, ends clean', () => {
  const start = travelFx(0, 'out');
  assert.equal(start.flash, 0);
  assert.equal(start.swap, false);
  const peak = travelFx(TRAVEL_OUT.charge + TRAVEL_OUT.hold * 0.5, 'out');
  assert.equal(peak.flash, 1);
  assert.equal(peak.swap, true);
  const end = travelFx(TRAVEL_OUT.charge + TRAVEL_OUT.hold + TRAVEL_OUT.develop, 'out');
  assert.equal(end.done, true);
  for (const k of ['flash', 'tear', 'aberr', 'sepia', 'radial', 'expose', 'fov']) assert.ok(Math.abs(end[k]) < 1e-6, k);
});

test('travel back: starts white, swaps early, the photo comes to life', () => {
  assert.equal(travelFx(0, 'back').flash, 1);
  assert.equal(travelFx(TRAVEL_BACK.hold * 0.6, 'back').swap, true);
  const mid = travelFx(TRAVEL_BACK.hold + TRAVEL_BACK.develop * 0.5, 'back');
  assert.ok(mid.sepia > 0 && mid.sepia < 1);
  const end = travelFx(TRAVEL_BACK.hold + TRAVEL_BACK.develop, 'back');
  assert.equal(end.done, true);
  assert.ok(end.sepia < 1e-6 && end.flash < 1e-6);
});

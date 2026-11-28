import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchHand } from '../src/ui/watch.js';

test('the stopwatch hand sweeps clockwise as time runs out', () => {
  assert.deepEqual(watchHand(60), { angle: 0, leftFrac: 1 });
  const q = watchHand(45);
  assert.ok(Math.abs(q.angle - Math.PI / 2) < 1e-9);
  assert.equal(q.leftFrac, 0.75);
  assert.ok(Math.abs(watchHand(0).angle - Math.PI * 2) < 1e-9);
  assert.equal(watchHand(500).leftFrac, 1, 'debug extra time is clamped');
});

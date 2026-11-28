import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestureAngles, GESTURES, GESTURE_FOR_ANIM } from '../src/npc/gestures.js';

test('gesture angles scale with weight and are empty when off', () => {
  assert.deepEqual(gestureAngles('hips', 0, 0), {});
  assert.deepEqual(gestureAngles('nope', 0, 1), {});
  const full = gestureAngles('hips', 0, 1);
  const half = gestureAngles('hips', 0, 0.5);
  assert.ok(Math.abs(half.UpperArmR[2] - full.UpperArmR[2] / 2) < 1e-9);
});

test('beats oscillate around the pose', () => {
  const rate = GESTURES.fist.rate;
  const a = gestureAngles('fist', 0.25 / rate, 1, 0).UpperArmR[0];
  const b = gestureAngles('fist', 0.75 / rate, 1, 0).UpperArmR[0];
  const pose = GESTURES.fist.pose.UpperArmR[0];
  assert.ok(a > pose && b < pose);
});

test('every anim-linked gesture exists', () => {
  for (const g of Object.values(GESTURE_FOR_ANIM)) assert.ok(GESTURES[g], g);
});

test('turning round slows the traveller, small corrections do not', async () => {
  const { turnSlowdown } = await import('../src/player/player.js');
  assert.equal(turnSlowdown(0.3), 1);
  assert.ok(Math.abs(turnSlowdown(Math.PI) - 0.4) < 1e-9);
  assert.ok(turnSlowdown(Math.PI / 2) < 1 && turnSlowdown(Math.PI / 2) > 0.4);
});

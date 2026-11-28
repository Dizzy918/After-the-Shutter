import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crownPoints } from '../src/world/trees.js';

test('crown points stay inside the lumpy ellipsoid and are deterministic', () => {
  const a = crownPoints(200, 1.5, 2.3, 4);
  assert.equal(a.length, 200);
  for (const [x, y, z] of a) {
    assert.ok(Math.hypot(x, z) <= 1.5 * 1.15 + 1e-9);
    assert.ok(Math.abs(y) <= 2.3 * 0.5 * 1.15 + 1e-9);
  }
  assert.deepEqual(crownPoints(5, 1, 1, 9), crownPoints(5, 1, 1, 9));
});

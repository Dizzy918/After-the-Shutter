import { test } from 'node:test';
import assert from 'node:assert/strict';
import { butterflyPath } from '../src/world/butterfly.js';

test('the butterfly rises and drifts away from where it started', () => {
  const from = { x: 2, y: 1, z: -3 };
  const a = butterflyPath(from, 0.2, 0.3);
  const b = butterflyPath(from, 3, 0.3);
  assert.ok(b.y > a.y + 2);
  assert.ok(Math.hypot(b.x - from.x, b.z - from.z) > Math.hypot(a.x - from.x, a.z - from.z));
});

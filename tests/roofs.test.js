import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ridgeOf } from '../src/world/roofs.js';

test('the ridge runs along the longer side', () => {
  const a = ridgeOf({ minX: -22, maxX: -4, minZ: 20, maxZ: 25 });
  assert.equal(a.alongX, true);
  assert.equal(a.len, 18);
  assert.equal(a.half, 2.5);
  const b = ridgeOf({ minX: -20, maxX: -11, minZ: -10, maxZ: 10 });
  assert.equal(b.alongX, false);
  assert.equal(b.len, 20);
  assert.equal(b.half, 4.5);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ribHeight } from '../src/world/containerTex.js';

test('container ribs repeat and stay within 0..1', () => {
  for (let u = 0; u < 1; u += 0.003) {
    const h = ribHeight(u);
    assert.ok(h >= 0 && h <= 1);
  }
  assert.equal(ribHeight(0.3 / 22), 1);
  assert.equal(ribHeight(0.8 / 22), 0);
  assert.equal(ribHeight(0.3 / 22), ribHeight(1.3 / 22));
});

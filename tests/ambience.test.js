import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSeamless } from '../src/core/ambience.js';

test('makeSeamless crossfades the tail into the head and trims it', () => {
  const d = new Float32Array([0, 0, 0, 0, 1, 1]);
  const out = makeSeamless(d, 2);
  assert.equal(out.length, 4);
  // First sample takes all of the tail; the join with the cut end is continuous.
  assert.equal(out[0], 1);
  assert.equal(out[1], 0.5);
});

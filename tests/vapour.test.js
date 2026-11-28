import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envelope } from '../src/world/vapour.js';

test('vapour envelope fades in, peaks, fades out to nothing', () => {
  assert.equal(envelope(0), 0);
  assert.equal(envelope(1), 0);
  assert.equal(envelope(0.18), 1);
  assert.ok(envelope(0.09) > 0.4 && envelope(0.09) < 0.6);
  assert.ok(envelope(0.5) > envelope(0.8));
  assert.ok(envelope(0.99) < 0.01);
});

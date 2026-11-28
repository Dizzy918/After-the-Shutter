import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gullAt } from '../src/world/life.js';

test('gulls stay over the river, near their circle', () => {
  const g = { cx: 0, cz: -40, r: 12, y: 12, speed: 6, phase: 1, dir: 1 };
  for (let t = 0; t < 60; t += 0.7) {
    const p = gullAt(g, t);
    assert.ok(Math.hypot(p.x - g.cx, (p.z - g.cz) / 0.6) < g.r * 1.2);
    assert.ok(p.y > 5 && p.y < 15);
    assert.ok(p.z < -18, 'over the water, beyond the quay');
  }
});

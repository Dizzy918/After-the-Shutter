// Builds the real 1926 colliders and flood-fills the walkable area from the
// player's spawn. Every interaction target must be reachable on foot, and the
// player must never be able to leave the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Colliders } from '../src/world/colliders.js';
import { buildPast } from '../src/world/past.js';
import { PLAYER, MAP } from '../src/world/layout.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const characters = load('characters');
const { interactions, items } = load('interactions');

const STEP = 0.25;
const REACH = 2.0; // interaction range (GAME_DESIGN §7.3)

const colliders = new Colliders();
buildPast(colliders);
// Static NPC bodies block too (mirrors npc/placeholders.js, minus the crowd).
for (const c of characters.characters) {
  if (['traveller', 'dog', 'crane_op', 'leader'].includes(c.id)) continue;
  colliders.addCircle({ x: c.spawn[0], z: c.spawn[2], r: 0.35 });
}
for (const [x, , z] of characters.police_line.positions) colliders.addCircle({ x, z, r: 0.35 });

const X0 = MAP.minX - 1, X1 = MAP.maxX + 1, Z0 = MAP.minZ - 1, Z1 = MAP.maxZ + 1;
const nx = Math.round((X1 - X0) / STEP) + 1;
const nz = Math.round((Z1 - Z0) / STEP) + 1;
const free = new Uint8Array(nx * nz);
for (let i = 0; i < nx; i++) {
  for (let j = 0; j < nz; j++) {
    const p = { x: X0 + i * STEP, z: Z0 + j * STEP };
    const q = colliders.resolveCircle({ ...p }, PLAYER.radius);
    free[i * nz + j] = Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.z - p.z) < 1e-6 ? 1 : 0;
  }
}
const spawn = characters.characters.find((c) => c.id === 'traveller').spawn;
const reach = new Uint8Array(nx * nz);
const cell = (x, z) => [Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP)];
{
  const [si, sj] = cell(spawn[0], spawn[2]);
  const queue = [[si, sj]];
  reach[si * nz + sj] = 1;
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const k = a * nz + b;
      if (!reach[k] && free[k]) {
        reach[k] = 1;
        queue.push([a, b]);
      }
    }
  }
}

/** Is there a reachable cell within REACH of (x, z), optionally filtered? */
function reachableNear(x, z, filter = () => true) {
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      if (!reach[i * nz + j]) continue;
      const px = X0 + i * STEP, pz = Z0 + j * STEP;
      if (Math.hypot(px - x, pz - z) <= REACH && filter(px, pz)) return true;
    }
  }
  return false;
}

const byId = Object.fromEntries(characters.characters.map((c) => [c.id, c]));

test('spawn point is free', () => {
  const [i, j] = cell(spawn[0], spawn[2]);
  assert.equal(free[i * nz + j], 1);
});

test('player cannot leave the map', () => {
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      if (!reach[i * nz + j]) continue;
      const x = X0 + i * STEP, z = Z0 + j * STEP;
      assert.ok(x > MAP.minX - 0.5 && x < MAP.maxX + 0.5 && z > MAP.minZ - 0.01 && z < MAP.maxZ + 0.6, `escaped at ${x}, ${z}`);
    }
  }
});

test('every interaction target is reachable on foot', () => {
  const targetPos = {
    sergeant: byId.sergeant.spawn,
    driver: byId.driver.spawn,
    owner: byId.owner.spawn,
    landlady: byId.landlady.spawn,
    gang: byId.gang.spawn,
    paperboy: byId.paperboy.route[0],
  };
  for (const it of interactions) {
    if (it.target === 'use_item') continue;
    const pos = it.position ?? targetPos[it.target];
    assert.ok(pos, `no position for ${it.id}`);
    assert.ok(reachableNear(pos[0], pos[2]), `${it.id} (${it.target}) is not reachable`);
  }
});

test('the paperboy loop and the ball are reachable', () => {
  for (const [x, , z] of byId.paperboy.route) assert.ok(reachableNear(x, z), `paperboy route point ${x}, ${z}`);
  const ball = items.find((i) => i.id === 'ball').spawn;
  assert.ok(reachableNear(ball[0], ball[2]), 'ball');
});

test('the sergeant can be approached from behind (north, the lorry side)', () => {
  const [sx, , sz] = byId.sergeant.spawn;
  assert.ok(reachableNear(sx, sz, (x, z) => z < sz - 0.3), 'no reachable spot north of the sergeant');
});

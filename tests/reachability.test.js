// Builds the real 1926 colliders and flood-fills the walkable area from the
// player's spawn. Every interaction target must be reachable on foot, and the
// player must never be able to leave the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Colliders } from '../src/world/colliders.js';
import { buildPast } from '../src/world/past.js';
import { floodFill } from './helpers/walkable.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const characters = load('characters');
const { interactions, items } = load('interactions');

const REACH = 2.0; // interaction range (GAME_DESIGN §7.3)

const colliders = new Colliders();
buildPast(colliders);
// Static NPC bodies block too (mirrors npc/placeholders.js, minus the crowd).
for (const c of characters.characters) {
  if (['traveller', 'dog', 'crane_op', 'leader'].includes(c.id)) continue;
  colliders.addCircle({ x: c.spawn[0], z: c.spawn[2], r: 0.35 });
}
for (const [x, , z] of characters.police_line.positions) colliders.addCircle({ x, z, r: 0.35 });

const spawn = characters.characters.find((c) => c.id === 'traveller').spawn;
const walk = floodFill(colliders, [spawn[0], spawn[2]]);
const reachableNear = (x, z, filter) => walk.near(x, z, REACH, filter);

const byId = Object.fromEntries(characters.characters.map((c) => [c.id, c]));

test('spawn point is free', () => {
  assert.ok(walk.startFree);
});

test('player cannot leave the map', () => {
  assert.equal(walk.escapes(), null);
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

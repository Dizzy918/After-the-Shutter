// The present-day scene: the player steps out of the booth and can reach the
// whole plaza, the walkway and the booth again, but never leave the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPresentWorld } from '../src/world/present.js';
import { floodFill } from './helpers/walkable.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const data = { characters: load('characters'), interactions: load('interactions'), endings: load('endings') };
const present = createPresentWorld({ data });
// Ambient walkers move; leave them out of the static walkability check.
present.colliders.setEnabled('ambient', false);
const exit = present.booth.exit;
const walk = floodFill(present.colliders, [exit.x, exit.z]);

test('booth exit is free and the booth is within reach', () => {
  assert.ok(walk.startFree, 'booth exit blocked');
  assert.ok(walk.near(present.booth.position.x, present.booth.position.z, 2.4), 'booth not reachable');
});

test('the plaza, walkway, pub and every plaque spot are reachable', () => {
  for (const [x, z, what] of [[0, 6, 'plaza'], [0, -16.5, 'walkway'], [10, 11, 'pub door'], [15, -15, 'east walkway']]) {
    assert.ok(walk.near(x, z), what);
  }
  for (const e of data.endings.endings) {
    const [x, , z] = e.plaque.position;
    assert.ok(walk.near(x, z, 2.5), `plaque for ${e.id} at ${x}, ${z}`);
  }
});

test('player cannot leave the present map', () => {
  assert.equal(walk.escapes(), null);
});

test('every ending dressing builds, and shows only its own groups and plaque', () => {
  for (const e of data.endings.endings) {
    present.showEnding(e);
    for (const name of e.dressing) assert.equal(present.groups[name]?.visible, true, `${e.id}: ${name}`);
    for (const [name, g] of Object.entries(present.groups)) {
      if (!name.startsWith('baseline_') && !e.dressing.includes(name)) assert.equal(g.visible, false, `${e.id} shows ${name}`);
    }
    assert.ok(present.plaque, `${e.id} has a plaque`);
  }
  present.showEnding(null);
  assert.equal(present.plaque, null);
});

test('dressing never blocks the booth or the plaque of its own ending', () => {
  for (const e of data.endings.endings) {
    present.showEnding(e);
    present.colliders.setEnabled('ambient', false);
    const w = floodFill(present.colliders, [exit.x, exit.z]);
    assert.ok(w.near(present.booth.position.x, present.booth.position.z, 2.4), `${e.id}: booth`);
    const [x, , z] = e.plaque.position;
    assert.ok(w.near(x, z, 2.2), `${e.id}: plaque at ${x}, ${z}`);
  }
  present.showEnding(null);
});

test('showEnding hides the baseline only for replacesBaseline endings', () => {
  const port = data.endings.endings.find((e) => e.replacesBaseline);
  present.showEnding(port);
  assert.equal(present.groups.baseline_flats.visible, false);
  assert.equal(present.groups.baseline_towers.visible, false);
  present.showEnding(null);
  assert.equal(present.groups.baseline_flats.visible, true);
});

test('people who stand around today are not placed inside solid things', async () => {
  const { PRESENT_SPOTS } = await import('../src/npc/ambient.js');
  const fresh = createPresentWorld({ data });
  const solid = fresh.colliders.boxes.filter((c) => c.enabled && c.blocksMovement && c.tag !== 'ambient');
  for (const [x, z, , what] of PRESENT_SPOTS) {
    if (what !== 'chat') continue; // sitters and the queue stand at furniture on purpose
    for (const c of solid) {
      const inside = x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ;
      assert.ok(!inside, `${what} spot ${x}, ${z} is inside ${c.tag}`);
    }
  }
});

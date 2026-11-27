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

test('showEnding hides the baseline only for replacesBaseline endings', () => {
  const port = data.endings.endings.find((e) => e.replacesBaseline);
  present.showEnding(port);
  assert.equal(present.groups.baseline_flats.visible, false);
  assert.equal(present.groups.baseline_towers.visible, false);
  present.showEnding(null);
  assert.equal(present.groups.baseline_flats.visible, true);
});

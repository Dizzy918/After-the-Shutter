// The arrest rule against the real 1926 layout (GAME_DESIGN §7.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { inViewCone } from '../src/gameplay/arrest.js';
import { Colliders } from '../src/world/colliders.js';
import { buildPast } from '../src/world/past.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const { arrest: cfg } = load('interactions');
const chars = load('characters');
const byId = Object.fromEntries(chars.characters.map((c) => [c.id, c]));
const yawOf = (f) => Math.atan2(f[0], f[2]);

const colliders = new Colliders();
buildPast(colliders);
const sees = (officer, target) =>
  inViewCone(officer, target, cfg) &&
  colliders.lineOfSight(new THREE.Vector3(officer.x, 1.6, officer.z), new THREE.Vector3(target.x, 1.2, target.z));

const officers = [
  ...chars.police_line.positions.map(([x, , z]) => ({ x, z, yaw: yawOf(chars.police_line.facing) })),
  { x: byId.sergeant.spawn[0], z: byId.sergeant.spawn[2], yaw: yawOf(byId.sergeant.facing) },
];

test('cone: in front within range is seen; behind, outside the angle or too far is not', () => {
  const o = { x: 0, z: 0, yaw: 0 }; // facing +Z
  assert.equal(inViewCone(o, { x: 0, z: 5 }, cfg), true);
  assert.equal(inViewCone(o, { x: 0, z: -5 }, cfg), false, 'behind');
  assert.equal(inViewCone(o, { x: 5, z: 5 }, cfg), false, '45° is outside ±35°');
  assert.equal(inViewCone(o, { x: 0, z: cfg.viewDistance + 0.1 }, cfg), false, 'too far');
});

test('stealing the whistle from behind (the lorry side) is safe from the whole line', () => {
  const [sx, , sz] = byId.sergeant.spawn;
  const behind = { x: sx, z: sz - 1.3 };
  for (const o of officers) assert.equal(sees(o, behind), false, `officer at ${o.x}, ${o.z} saw it`);
});

test('stealing the whistle from the front is seen by the sergeant', () => {
  const [sx, , sz] = byId.sergeant.spawn;
  const front = { x: sx, z: sz + 1.3 };
  assert.equal(officers.some((o) => sees(o, front)), true);
});

test("picking Marlowe's pocket is out of the line's sight; PC Barlow coming up the beat sees it", () => {
  const [ox, , oz] = byId.owner.spawn;
  const spot = { x: ox + 1.2, z: oz };
  for (const o of officers) assert.equal(sees(o, spot), false);
  const barlowWalkingNorth = { x: -9, z: -2, yaw: 0 };
  assert.equal(sees(barlowWalkingNorth, spot), true);
  const barlowWalkingSouthPast = { x: -9, z: 0, yaw: Math.PI };
  assert.equal(sees(barlowWalkingSouthPast, spot), false, 'walking away: safe');
});

test('walls and cargo block line of sight', () => {
  // Cargo stack east of the lorry (1.8 m tall): eye and chest both below the top.
  const o = { x: 15, z: -12, yaw: Math.PI / 2 };
  assert.equal(inViewCone(o, { x: 19.3, z: -12 }, cfg), true);
  assert.equal(sees(o, { x: 19.3, z: -12 }), false);
});

// ---- head look (NPCs glance at the player) ----
import { lookAngles } from '../src/npc/headLook.js';

test('look angles: straight ahead, to the side, clamped, and nothing behind', () => {
  const eye = { x: 0, y: 1.6, z: 0 };
  assert.ok(Math.abs(lookAngles(eye, { x: 0, y: 1.6, z: 5 }, 0).yaw) < 1e-9);
  assert.ok(lookAngles(eye, { x: 5, y: 1.6, z: 5 }, 0).yaw > 0.7);
  assert.equal(lookAngles(eye, { x: 5, y: 1.6, z: 0.1 }, 0).yaw, 1.15); // clamped
  assert.equal(lookAngles(eye, { x: 0, y: 1.6, z: -5 }, 0), null); // behind
});

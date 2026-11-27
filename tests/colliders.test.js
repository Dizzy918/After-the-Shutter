import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Colliders } from '../src/world/colliders.js';

const R = 0.35;

test('circle is pushed out of a box and slides along it', () => {
  const c = new Colliders();
  c.addBox({ minX: 0, maxX: 4, minZ: 0, maxZ: 4 });
  const p = { x: -0.1, z: 2 };
  c.resolveCircle(p, R);
  assert.ok(Math.abs(p.x - -R) < 1e-9, 'pushed to the west face');
  assert.equal(p.z, 2, 'tangential position kept (slides)');
});

test('centre inside a box exits through the nearest face', () => {
  const c = new Colliders();
  c.addBox({ minX: 0, maxX: 4, minZ: 0, maxZ: 1 });
  const p = { x: 2, z: 0.9 };
  c.resolveCircle(p, R);
  assert.ok(Math.abs(p.z - (1 + R)) < 1e-9);
});

test('circle vs circle keeps the sum of radii', () => {
  const c = new Colliders();
  c.addCircle({ x: 0, z: 0, r: 0.5 });
  const p = { x: 0.3, z: 0 };
  c.resolveCircle(p, R);
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - (0.5 + R)) < 1e-9);
});

test('disabled colliders are ignored; setEnabled toggles by tag', () => {
  const c = new Colliders();
  c.addBox({ minX: 0, maxX: 1, minZ: 0, maxZ: 1, tag: 'doors' });
  c.setEnabled('doors', false);
  const p = { x: 0.5, z: 0.5 };
  c.resolveCircle(p, R);
  assert.deepEqual(p, { x: 0.5, z: 0.5 });
});

test('camera ray stops at blocking boxes only', () => {
  const c = new Colliders();
  c.addBox({ minX: 2, maxX: 3, minZ: -1, maxZ: 1, maxY: 5, blocksCamera: true });
  c.addBox({ minX: 1, maxX: 1.5, minZ: -1, maxZ: 1, maxY: 5, invisible: true });
  const d = c.raycast(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), 10);
  assert.ok(Math.abs(d - 2) < 1e-9);
});

test('line of sight is blocked by walls but not by invisible edges', () => {
  const c = new Colliders();
  c.addBox({ minX: 2, maxX: 3, minZ: -1, maxZ: 1, maxY: 5 });
  assert.equal(c.lineOfSight(new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(5, 1.6, 0)), false);
  assert.equal(c.lineOfSight(new THREE.Vector3(0, 1.6, 5), new THREE.Vector3(5, 1.6, 5)), true);
  const d = new Colliders();
  d.addBox({ minX: 2, maxX: 3, minZ: -1, maxZ: 1, invisible: true });
  assert.equal(d.lineOfSight(new THREE.Vector3(0, 1, 0), new THREE.Vector3(5, 1, 0)), true);
});

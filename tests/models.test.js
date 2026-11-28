// The real model files flatten, merge and rig without errors (Phase 6).
// Runs only on the files that exist in public/assets/models.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODEL_NAMES, registerModel, modelGeometry, fittedGeometry, riggedModel, posedGeometry } from '../src/core/models.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// container.glb is textured (WebP image): GLTFLoader can't decode images under Node.
const TEXTURED = ['container'];
const present = MODEL_NAMES.filter((n) => !TEXTURED.includes(n) && existsSync(`public/assets/models/${n}.glb`));
for (const name of present) {
  const buf = readFileSync(`public/assets/models/${name}.glb`);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  registerModel(name, await new Promise((res, rej) => loader.parse(ab, '', res, rej)));
}

test('every model flattens to one float geometry with colours', () => {
  for (const name of present) {
    const g = modelGeometry(name, { __tint: 0x888888 });
    assert.ok(g, name);
    assert.ok(g.attributes.color, `${name} has colours`);
    assert.ok(g.attributes.position.array instanceof Float32Array, `${name} float positions`);
  }
});

test('flattened models merge with each other (one draw call per world)', () => {
  const geos = present.map((n) => fittedGeometry(n, 1, 1, 1));
  assert.ok(mergeGeometries(geos, false));
  const box = new THREE.Box3().setFromBufferAttribute(geos[0].attributes.position);
  assert.ok(Math.abs(box.max.y - box.min.y - 1) < 1e-3);
});

test('rigged characters become one skinned mesh with clips', () => {
  for (const name of ['human', 'human_suit', 'human_female', 'human_female_casual', 'horse', 'dog'].filter((n) => present.includes(n))) {
    const rig = riggedModel(name, { Shirt: 0xff0000 });
    let skinned = 0;
    rig.object.traverse((o) => (skinned += o.isSkinnedMesh ? 1 : 0));
    assert.equal(skinned, 1, name);
    assert.ok(rig.clips.some((c) => c.name === 'idle'), `${name} has idle`);
  }
});

test('the posed crowd docker is about 1.75 m tall', { skip: !present.includes('human') }, () => {
  const g = posedGeometry('human', {}, 'idle', 0.3);
  g.computeBoundingBox();
  const h = g.boundingBox.max.y - g.boundingBox.min.y;
  assert.ok(h > 1.5 && h < 2.0, `height ${h}`);
});

test('item meshes use the glTF items at their real size', async () => {
  const { makeItemMesh } = await import('../src/gameplay/itemModels.js');
  const want = { ball: ['ball', 0.24], notes: ['notes', 0.044], whistle: ['whistle', 0.071], key: ['key', 0.02], gin: ['gin_bottle', 0.33] };
  for (const [id, [file, h]] of Object.entries(want)) {
    if (!present.includes(file)) continue;
    const g = makeItemMesh(id);
    assert.equal(g.children.length, 1, `${id} is one model mesh, not primitives`);
    const box = new THREE.Box3().setFromObject(g);
    assert.ok(Math.abs(box.min.y) < 1e-3, `${id} sits on the ground`);
    assert.ok(Math.abs(box.max.y - h) < 0.01, `${id} height ${box.max.y}`);
  }
});

test('the tripod camera lens lines up with the photo lens (0, 1.3, 0.45)', { skip: !present.includes('camera_tripod') }, () => {
  // Same transform as buildTripod in src/world/pastProps.js.
  const g = modelGeometry('camera_tripod').scale(1.1, 1.1, 1.1).translate(0.044, 0, 0);
  const p = g.attributes.position;
  let maxZ = -Infinity;
  for (let i = 0; i < p.count; i++) maxZ = Math.max(maxZ, p.getZ(i));
  const front = { x: 0, y: 0, n: 0 };
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) > maxZ - 0.07) { front.x += p.getX(i); front.y += p.getY(i); front.n++; }
  }
  assert.ok(Math.abs(maxZ - 0.45) < 0.03, `lens front z ${maxZ}`);
  assert.ok(Math.abs(front.y / front.n - 1.3) < 0.06, `lens height ${front.y / front.n}`);
  assert.ok(Math.abs(front.x / front.n) < 0.05, `lens x ${front.x / front.n}`);
});

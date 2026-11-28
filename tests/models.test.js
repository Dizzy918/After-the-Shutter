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

// Measure a GLB as three.js will see it: world-space size, feet height and facing.
// Usage: node tools/assets/measure.mjs file.glb [eyeMaterialRegex] [clipRegex]
// Facing = direction from the body centre to the centroid of the material that
// matches eyeMaterialRegex (default /eye/i), in the XZ plane. Game wants +Z.
import fs from 'node:fs';
globalThis.self ??= globalThis; // GLTFLoader touches self.URL for textures (not rendered here)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const [file, eyeRe = 'eye', clipRe = 'idle'] = process.argv.slice(2);
const buf = fs.readFileSync(file);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

const mats_ = (o) => (Array.isArray(o.material) ? o.material : [o.material]).map((m) => m.name);
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab, '', (gltf) => {
  const root = gltf.scene;
  const clip = gltf.animations.find((a) => new RegExp(clipRe, 'i').test(a.name));
  if (clip) {
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(clip).play();
    mixer.update(0.01);
  }
  root.updateMatrixWorld(true);

  const all = new THREE.Box3();
  const eye = new THREE.Box3();
  const v = new THREE.Vector3();
  const mats = [];
  let tris = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const own = Array.isArray(o.material) ? o.material : [o.material];
    mats.push(...mats_(o));
    tris += (o.geometry.index ? o.geometry.index.count : pos.count) / 3;
    const isEye = own.some((m) => new RegExp(eyeRe, 'i').test(m.name));
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
      v.applyMatrix4(o.matrixWorld);
      all.expandByPoint(v);
      if (isEye) eye.expandByPoint(v);
    }
  });
  const size = all.getSize(new THREE.Vector3());
  const c = all.getCenter(new THREE.Vector3());
  const e = eye.isEmpty() ? null : eye.getCenter(new THREE.Vector3());
  const f = (x) => x.toFixed(3);
  console.log(JSON.stringify({
    file: file.split('/').pop(),
    clip: clip?.name ?? null,
    size: [f(size.x), f(size.y), f(size.z)],
    minY: f(all.min.y),
    centreXZ: [f(c.x), f(c.z)],
    facing: e ? [f(e.x - c.x), f(e.z - c.z)] : null,
    clips: gltf.animations.map((a) => a.name),
    materials: [...new Set(mats)],
    tris,
  }));
}, (err) => { console.error(file, err.message); process.exit(1); });

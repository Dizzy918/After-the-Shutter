// Dump flat-shaded triangles of a GLB as JSON for a quick orthographic preview
// (front = looking down -Z at the model's +Z side, side = looking from +X, top).
//   node tools/assets/views.mjs file.glb > out.json   then   python3 tools/assets/views.py out.json out.png
import fs from 'node:fs';
globalThis.self ??= globalThis; // GLTFLoader touches self.URL for textures (not rendered here)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const file = process.argv[2];
const buf = fs.readFileSync(file);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab, '', (gltf) => {
  const root = gltf.scene;
  const idle = gltf.animations.find((a) => /^idle$/i.test(a.name));
  if (idle) { const m = new THREE.AnimationMixer(root); m.clipAction(idle).play(); m.update(0.01); }
  root.updateMatrixWorld(true);
  const tris = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const gr of groups) {
      const c = mats[gr.materialIndex ?? 0]?.color ?? new THREE.Color(0.7, 0.7, 0.7);
      const col = [c.r, c.g, c.b].map((x) => Math.round(Math.pow(x, 1 / 2.2) * 255));
      for (let i = gr.start; i < gr.start + gr.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          const vi = idx ? idx.getX(i + k) : i + k;
          v[k].fromBufferAttribute(pos, vi);
          if (o.isSkinnedMesh) o.applyBoneTransform(vi, v[k]);
          v[k].applyMatrix4(o.matrixWorld);
        }
        tris.push([...v.map((p) => [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)]), col]);
      }
    }
  });
  process.stdout.write(JSON.stringify(tris));
}, (e) => { console.error(e.message); process.exit(1); });

// glTF models from public/assets/models (see MANIFEST.md): preloaded once at
// boot, then handed out synchronously. Every model is flattened to a single
// vertex-coloured geometry (one draw call; recolour by material name). Rigged
// models become one SkinnedMesh + AnimationMixer. If a file is missing, or
// we're under Node (tests), every getter returns null and callers keep their
// grey-box placeholder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MODEL_NAMES = [
  'human', 'human_suit', 'human_female', 'human_female_casual', 'horse', 'dog',
  'crate', 'crate_small', 'barrel', 'sacks', 'cart', 'cart_market', 'barge', 'lorry_1920s',
  'gas_lamp', 'container', 'modern_crane', 'bench', 'cafe_table', 'cafe_chair', 'bike',
  'ball', 'whistle', 'key', 'gin_bottle', 'notes', 'camera_tripod',
];

/** @type {Map<string, import('three/addons/loaders/GLTFLoader.js').GLTF>} */
const loaded = new Map();
/** @type {Map<string, THREE.BufferGeometry>} */
const geoCache = new Map();

/** Shared material for every flattened model (colours live in the vertices). */
export const vertexColourMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
const skinnedMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });

/**
 * Load every model that exists. Never rejects: a failed file just stays missing.
 * @param {{ has: (p: string) => boolean, url: (p: string) => string }} assets
 * @param {(done: number, total: number) => void} [onProgress]
 */
export async function preloadModels(assets, onProgress) {
  const files = MODEL_NAMES.filter((n) => assets.has(`assets/models/${n}.glb`));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  onProgress?.(0, files.length);
  await Promise.all(
    files.map(async (name) => {
      try {
        loaded.set(name, await loader.loadAsync(assets.url(`assets/models/${name}.glb`)));
      } catch (err) {
        console.warn(`[models] ${name}.glb failed to load`, err);
      }
      onProgress?.(++done, files.length);
    }),
  );
}

/** Register an already-parsed model (tests parse the files directly in Node). */
export function registerModel(name, gltf) {
  loaded.set(name, gltf);
}

/** @param {string} name */
export const hasModel = (name) => loaded.has(name);

/**
 * One merged, vertex-coloured geometry in metres (origin at the base, facing +Z).
 * Cached per name + colours; callers get their own clone.
 * @param {string} name
 * @param {Record<string, number>} [colours] material name → hex colour (`__desat` 0..1 greys, then `__tint` multiplies every colour)
 * @returns {THREE.BufferGeometry | null}
 */
export function modelGeometry(name, colours = {}) {
  const gltf = loaded.get(name);
  if (!gltf) return null;
  const key = `${name}|${JSON.stringify(colours)}`;
  if (!geoCache.has(key)) {
    gltf.scene.updateMatrixWorld(true);
    const parts = [];
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = colourise(toFloat(o.geometry.clone()).applyMatrix4(o.matrixWorld), o.material, colours);
      g.deleteAttribute('skinIndex');
      g.deleteAttribute('skinWeight');
      parts.push(g);
    });
    geoCache.set(key, mergeGeometries(parts, false));
  }
  return geoCache.get(key).clone();
}

/**
 * A plain clone of the whole model (keeps its own materials and textures, e.g.
 * the textured container). Costs one draw call per material.
 * @returns {THREE.Object3D | null}
 */
export function modelScene(name) {
  const gltf = loaded.get(name);
  if (!gltf) return null;
  const o = gltf.scene.clone(true);
  o.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true;
  });
  return o;
}

/**
 * Same geometry scaled to fit a w × h × d box (base at y = 0).
 * @returns {THREE.BufferGeometry | null}
 */
export function fittedGeometry(name, w, h, d, colours) {
  const geo = modelGeometry(name, colours);
  if (!geo) return null;
  geo.computeBoundingBox();
  const s = new THREE.Vector3();
  geo.boundingBox.getSize(s);
  const c = new THREE.Vector3();
  geo.boundingBox.getCenter(c);
  geo.translate(-c.x, -geo.boundingBox.min.y, -c.z);
  geo.scale(w / s.x, h / s.y, d / s.z);
  return geo;
}

/**
 * A rigged model as one SkinnedMesh with its own mixer.
 * @param {string} name
 * @param {Record<string, number>} [colours]
 * @returns {{ object: THREE.Object3D, mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[] } | null}
 */
export function riggedModel(name, colours = {}) {
  const gltf = loaded.get(name);
  if (!gltf) return null;
  const object = cloneSkinned(gltf.scene);
  if (name.startsWith('human')) refineProportions(object);
  const skinned = [];
  object.traverse((o) => {
    if (o.isSkinnedMesh) skinned.push(o);
  });
  if (skinned.length) {
    const first = skinned[0];
    const geo = mergeGeometries(skinned.map((m) => colourise(toFloat(m.geometry.clone()), m.material, colours)), false);
    const mesh = new THREE.SkinnedMesh(geo, skinnedMaterial);
    mesh.name = `${name}-body`;
    mesh.castShadow = true;
    mesh.position.copy(first.position);
    mesh.quaternion.copy(first.quaternion);
    mesh.scale.copy(first.scale);
    first.parent.add(mesh);
    mesh.bind(first.skeleton, first.bindMatrix);
    for (const m of skinned) m.removeFromParent();
  }
  return { object, mixer: new THREE.AnimationMixer(object), clips: gltf.animations };
}

/**
 * The Quaternius humans are stylised: oversized mitten hands and a large head.
 * Scale those bones towards real proportions (the clips key no scale, so this
 * sticks). Hats, goggles and anything else attached later follow the bones.
 */
export const HUMAN_BONE_SCALE = { PalmL: 0.74, PalmR: 0.74, Head: 0.9, Neck: 0.94, FootL: 0.88, FootR: 0.88 };
function refineProportions(object) {
  for (const [bone, k] of Object.entries(HUMAN_BONE_SCALE)) object.getObjectByName(bone)?.scale.multiplyScalar(k);
  // Things placed on the head in the original proportions shrink with it (see attachToHead).
  object.userData.headShrink = HUMAN_BONE_SCALE.Head * HUMAN_BONE_SCALE.Neck;
}

/**
 * A rigged model frozen in one pose (first frame of `clip`) as plain geometry,
 * for instanced crowds and bronze statues.
 * @returns {THREE.BufferGeometry | null}
 */
export function posedGeometry(name, colours = {}, clip = 'idle', time = 0) {
  const rig = riggedModel(name, colours);
  if (!rig) return null;
  const c = rig.clips.find((a) => a.name === clip);
  if (c) {
    rig.mixer.clipAction(c).play();
    rig.mixer.setTime(time);
  }
  rig.object.updateMatrixWorld(true);
  let mesh = null;
  rig.object.traverse((o) => {
    if (o.isSkinnedMesh) mesh = o;
  });
  if (!mesh) return null;
  const src = mesh.geometry;
  const pos = new Float32Array(src.attributes.position.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < src.attributes.position.count; i++) {
    mesh.getVertexPosition(i, v);
    v.applyMatrix4(mesh.matrixWorld);
    v.toArray(pos, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', src.attributes.color.clone());
  if (src.index) geo.setIndex(src.index.clone());
  geo.computeVertexNormals();
  return geo;
}

/**
 * Meshopt quantises positions/normals (Int16/Int8, normalised). Convert to
 * plain Float32 so transforms don't clamp and every part merges together.
 */
function toFloat(geo) {
  for (const name of ['position', 'normal', 'skinWeight']) {
    const a = geo.attributes[name];
    if (!a || (a.array instanceof Float32Array && !a.normalized)) continue;
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
    }
    geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  const si = geo.attributes.skinIndex;
  if (si && !(si.array instanceof Uint16Array)) geo.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(si.array), si.itemSize));
  return geo;
}

/** Keep position/normal (+ skin), add a colour attribute from the material. */
function colourise(geo, material, colours) {
  for (const k of Object.keys(geo.attributes)) {
    if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) geo.deleteAttribute(k);
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.index) {
    const idx = [];
    for (let i = 0; i < geo.attributes.position.count; i++) idx.push(i);
    geo.setIndex(idx);
  }
  const m = Array.isArray(material) ? material[0] : material;
  const col = colours[m?.name] !== undefined ? new THREE.Color(colours[m.name]) : (m?.color?.clone() ?? new THREE.Color(0x888888));
  if (colours.__desat) {
    const l = col.r * 0.3 + col.g * 0.59 + col.b * 0.11;
    col.lerp(new THREE.Color(l, l, l), colours.__desat);
  }
  if (colours.__tint !== undefined) col.multiply(new THREE.Color(colours.__tint)); // e.g. darken a bright model for 1926
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  geo.morphAttributes = {};
  return geo;
}

/**
 * Maps the game's animation names onto the model's clips.
 * @type {Record<string, string[]>} anim → clip names to try in order
 */
export const CLIP_FOR = {
  idle: ['idle'],
  walk: ['walk'],
  run: ['run', 'gallop'],
  gallop: ['gallop', 'run'],
  cheer: ['cheer'],
  jig: ['cheer'],
  gestureBig: ['idle'], // arms: the orate gesture (npc/gestures.js)
  gesture: ['idle'],
  rear: ['jump', 'kick'],
  sleep: ['idle_low', 'sit', 'idle'],
  bark: ['bark'],
  stumble: ['walk'],
  pose: ['cheer'],
  push: ['interact'],
  eat: ['eat'],
};

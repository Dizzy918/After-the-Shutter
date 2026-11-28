// Draw-call reduction: bake flat-coloured, opaque, static meshes into one
// vertex-coloured mesh that shares `vertexColourMaterial` with the imported
// models. Textured, glowing, transparent or skinned meshes are left alone.
// Per-material roughness/metalness is traded for one shared look; at the
// scale these props are seen, that's not noticeable.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vertexColourMaterial } from '../core/models.js';

const _m = new THREE.Matrix4();
const _inv = new THREE.Matrix4();

/** Can this mesh's look be expressed as plain vertex colours? */
export function isBakeable(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences) return false;
  const m = o.material;
  if (!m || Array.isArray(m)) return false;
  if (m === vertexColourMaterial) return !!o.geometry.attributes.color;
  if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return false;
  if (m.userData?.texture) return false; // a texture that may still be loading
  if (m.map || m.emissiveMap || m.alphaMap || m.normalMap || m.transparent || m.alphaTest > 0) return false;
  if (m.vertexColors || m.side !== THREE.FrontSide) return false;
  if (m.emissiveIntensity > 0 && m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001) return false;
  if (m.onBeforeCompile && m.onBeforeCompile.toString().replace(/\s/g, '') !== 'onBeforeCompile(){}') return false;
  return true;
}

/** Geometry in `root`'s space with position, normal and a colour attribute only. */
function prepared(o, root) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
  o.updateWorldMatrix(true, false);
  root.updateWorldMatrix(true, false);
  _inv.copy(root.matrixWorld).invert();
  _m.multiplyMatrices(_inv, o.matrixWorld);
  g.applyMatrix4(_m);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (o.material === vertexColourMaterial) {
    const src = g.attributes.color;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([src.getX(i), src.getY(i), src.getZ(i)], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  } else {
    const c = o.material.color;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
  g.morphAttributes = {};
  g.clearGroups();
  return g;
}

/**
 * Merge every bakeable mesh under `root` (skipping any subtree in `keep`) into
 * one vertex-coloured mesh added to `root`. Returns how many meshes were merged.
 * @param {THREE.Object3D} root
 * @param {{ keep?: Set<THREE.Object3D>, name?: string, castShadow?: boolean }} [opts]
 */
export function bakeStatic(root, opts = {}) {
  const keep = opts.keep ?? new Set();
  const found = [];
  const walk = (o) => {
    if (keep.has(o)) return;
    if (o !== root && isBakeable(o) && o.visible) found.push(o);
    for (const c of o.children) walk(c);
  };
  walk(root);
  if (found.length < 2) return 0;
  const parts = found.map((o) => prepared(o, root));
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) return 0;
  let shadow = false;
  for (const o of found) {
    shadow ||= o.castShadow;
    o.parent?.remove(o);
  }
  const mesh = new THREE.Mesh(merged, vertexColourMaterial);
  mesh.name = opts.name ?? `${root.name || 'group'}:baked`;
  mesh.castShadow = opts.castShadow ?? shadow;
  mesh.receiveShadow = true;
  root.add(mesh);
  return found.length;
}

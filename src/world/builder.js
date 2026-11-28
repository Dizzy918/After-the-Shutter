// Collects primitive geometry per material and merges it into one mesh per
// material, so the whole static level costs a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1);

export class StaticBuilder {
  /** @param {Record<string, THREE.Material>} materials */
  constructor(materials) {
    this.materials = materials;
    /** @type {Map<string, THREE.BufferGeometry[]>} */
    this.parts = new Map();
    /** Optional parent transform applied to everything added (see withTransform). */
    this.base = null;
  }

  /**
   * Run `fn` with a local frame at (x, y, z) rotated rotY around Y.
   * Lets helpers like carts be written in local coordinates.
   */
  withTransform(x, y, z, rotY, fn) {
    const prev = this.base;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
      ONE,
    );
    this.base = prev ? prev.clone().multiply(m) : m;
    fn();
    this.base = prev;
  }

  /** Axis-aligned box from extents. */
  box(mat, minX, maxX, minY, maxY, minZ, maxZ) {
    this.boxAt(mat, (minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2, maxX - minX, maxY - minY, maxZ - minZ);
  }

  /** Box centred at (x, y, z) with size (w, h, d) and optional rotation (radians). */
  boxAt(mat, x, y, z, w, h, d, rotY = 0, rotX = 0, rotZ = 0) {
    this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rotX, rotY, rotZ);
  }

  /** Vertical cylinder centred at (x, y, z). */
  cylinder(mat, x, y, z, rTop, rBottom, h, seg = 10, rotX = 0, rotZ = 0) {
    this.add(mat, new THREE.CylinderGeometry(rTop, rBottom, h, seg), x, y, z, rotX, 0, rotZ);
  }

  /**
   * Box stretched between two points (jibs, legs, cables, struts).
   * @param {number[]} from [x, y, z]
   * @param {number[]} to [x, y, z]
   */
  beam(mat, from, to, w, h = w) {
    const a = new THREE.Vector3(...from);
    const dir = new THREE.Vector3(...to).sub(a);
    const len = dir.length();
    dir.divideScalar(len);
    const geo = new THREE.BoxGeometry(w, h, len);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const mid = a.addScaledVector(dir, len / 2);
    const m = new THREE.Matrix4().compose(mid, q, ONE);
    if (this.base) m.premultiply(this.base);
    geo.applyMatrix4(m);
    this._push(mat, geo);
  }

  /** Add any geometry, placed at (x, y, z) with Euler rotation. Takes ownership of `geo`. */
  add(mat, geo, x = 0, y = 0, z = 0, rotX = 0, rotY = 0, rotZ = 0) {
    _e.set(rotX, rotY, rotZ);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _m.compose(_p, _q, ONE);
    if (this.base) _m.premultiply(this.base);
    geo.applyMatrix4(_m);
    this._push(mat, geo);
  }

  /**
   * Add a model's flattened geometry (see core/models.js) to the shared
   * vertex-colour bucket: every model in the level costs one draw call together.
   * No-op (returns false) when the model isn't available.
   */
  model(geo, x = 0, y = 0, z = 0, rotY = 0, scale = 1) {
    if (!geo) return false;
    if (scale !== 1) geo.scale(scale, scale, scale);
    this.add('models', geo, x, y, z, 0, rotY, 0);
    return true;
  }

  _push(mat, geo) {
    if (geo.index === null) geo = toIndexed(geo);
    if (!this.materials[mat]) throw new Error(`StaticBuilder: unknown material "${mat}"`);
    const tile = this.materials[mat].userData?.tile;
    if (tile) worldUVs(geo, tile);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(geo);
  }

  /**
   * Merge everything into a Group (one mesh per material) and reset.
   * @param {string} name
   * @param {{ noShadow?: string[] }} [opts] material keys that should not cast shadows
   */
  build(name, opts = {}) {
    const noShadow = new Set(opts.noShadow ?? []);
    const group = new THREE.Group();
    group.name = name;
    for (const [key, geos] of this.parts) {
      for (const g of geos) g.clearGroups();
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) throw new Error(`StaticBuilder: could not merge "${key}"`);
      const mesh = new THREE.Mesh(merged, this.materials[key]);
      mesh.name = `${name}:${key}`;
      mesh.castShadow = !noShadow.has(key);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

function toIndexed(geo) {
  const count = geo.attributes.position.count;
  const idx = new Array(count);
  for (let i = 0; i < count; i++) idx[i] = i;
  geo.setIndex(idx);
  return geo;
}

/** Box-project UVs from world position along the face normal's main axis (1 repeat per `tile` m). */
function worldUVs(geo, tile) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  if (!n) return;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) {
      u = p.getX(i);
      v = p.getZ(i);
    } else if (ax >= az) {
      u = p.getZ(i);
      v = p.getY(i);
    } else {
      u = p.getX(i);
      v = p.getY(i);
    }
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

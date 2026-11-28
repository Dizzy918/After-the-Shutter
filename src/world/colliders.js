// Simple custom collision for the player and NPCs (no physics engine):
// circles in XZ vs axis-aligned boxes and circles. Boxes also carry a Y range
// so they can block the camera and lines of sight (arrest rule).
import * as THREE from 'three';

/**
 * @typedef {object} BoxCollider
 * @property {'box'} kind
 * @property {number} minX @property {number} maxX
 * @property {number} minZ @property {number} maxZ
 * @property {number} minY @property {number} maxY
 * @property {boolean} invisible   map-edge wall: blocks movement only
 * @property {boolean} blocksMovement false = camera/sight blocker only (e.g. a round object's camera box)
 * @property {boolean} blocksCamera large solid things the camera must not pass through
 * @property {boolean} blocksSight  things officers cannot see through
 * @property {string|null} tag
 * @property {boolean} enabled
 * @property {THREE.Box3} box3
 *
 * @typedef {object} CircleCollider
 * @property {'circle'} kind
 * @property {number} x @property {number} z @property {number} r
 * @property {number} maxY
 * @property {string|null} tag
 * @property {boolean} enabled
 */

const ITERATIONS = 3;

export class Colliders {
  constructor() {
    /** @type {BoxCollider[]} */
    this.boxes = [];
    /** @type {CircleCollider[]} */
    this.circles = [];
    this._ray = new THREE.Ray();
    this._hit = new THREE.Vector3();
  }

  /** @returns {BoxCollider} */
  // Solid things taller than ~head height (kiosks, sheds, stacks) also keep the
  // follow camera out, so it never ends up inside them; set blocksCamera to override.
  addBox({ minX, maxX, minZ, maxZ, minY = 0, maxY = 3, invisible = false, blocksMovement = true, blocksCamera = blocksMovement && maxY >= 2.2, blocksSight, tag = null }) {
    const c = {
      kind: 'box', minX, maxX, minZ, maxZ, minY, maxY,
      invisible,
      blocksMovement,
      blocksCamera: invisible ? false : blocksCamera,
      blocksSight: invisible ? false : (blocksSight ?? true),
      tag, enabled: true,
      box3: new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ)),
    };
    this.boxes.push(c);
    return c;
  }

  /** @returns {CircleCollider} */
  addCircle({ x, z, r, maxY = 2, tag = null }) {
    const c = { kind: 'circle', x, z, r, maxY, tag, enabled: true };
    this.circles.push(c);
    return c;
  }

  /** Enable/disable every collider with this tag (e.g. 'warehouse_doors' when they open). */
  setEnabled(tag, enabled) {
    for (const c of this.boxes) if (c.tag === tag) c.enabled = enabled;
    for (const c of this.circles) if (c.tag === tag) c.enabled = enabled;
  }

  removeTag(tag) {
    this.boxes = this.boxes.filter((c) => c.tag !== tag);
    this.circles = this.circles.filter((c) => c.tag !== tag);
  }

  /**
   * Push a circle (x, z, radius) out of every collider. Mutates and returns `p`.
   * Sliding along walls falls out of resolving the penetration only.
   * @param {{x:number, z:number}} p
   * @param {number} radius
   * @param {(c: BoxCollider|CircleCollider) => boolean} [ignore]
   */
  resolveCircle(p, radius, ignore) {
    for (let it = 0; it < ITERATIONS; it++) {
      let moved = false;
      for (const b of this.boxes) {
        if (!b.enabled || !b.blocksMovement || (ignore && ignore(b))) continue;
        if (pushOutOfBox(p, radius, b)) moved = true;
      }
      for (const c of this.circles) {
        if (!c.enabled || (ignore && ignore(c))) continue;
        if (pushOutOfCircle(p, radius, c)) moved = true;
      }
      if (!moved) break;
    }
    return p;
  }

  /**
   * Distance along a ray to the nearest box with the given property, or Infinity.
   * @param {THREE.Vector3} origin
   * @param {THREE.Vector3} dir normalised
   * @param {number} maxDist
   * @param {'blocksCamera'|'blocksSight'} prop
   */
  raycast(origin, dir, maxDist, prop = 'blocksCamera') {
    this._ray.set(origin, dir);
    let best = Infinity;
    for (const b of this.boxes) {
      if (!b.enabled || !b[prop]) continue;
      if (b.box3.containsPoint(origin)) continue; // never trap a ray that starts inside
      const hit = this._ray.intersectBox(b.box3, this._hit);
      if (!hit) continue;
      const d = hit.distanceTo(origin);
      if (d < best && d <= maxDist) best = d;
    }
    return best;
  }

  /** True if nothing that blocks sight lies between a and b. */
  lineOfSight(a, b) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-6) return true;
    dir.divideScalar(len);
    return this.raycast(a, dir, len, 'blocksSight') === Infinity;
  }

  /** Wireframe view of all colliders for the debug key C. */
  buildDebugMesh() {
    const pos = [];
    const col = [];
    const push = (x1, y1, z1, x2, y2, z2, c) => {
      pos.push(x1, y1, z1, x2, y2, z2);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    };
    const red = new THREE.Color(0xff4040);
    const cyan = new THREE.Color(0x40e0ff);
    const yellow = new THREE.Color(0xffe040);
    const grey = new THREE.Color(0x777777);
    for (const b of this.boxes) {
      const c = !b.enabled ? grey : b.invisible ? red : b.blocksCamera ? cyan : yellow;
      const ys = [b.minY + 0.02, b.maxY];
      const corners = [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]];
      for (const y of ys) {
        for (let i = 0; i < 4; i++) {
          const [x1, z1] = corners[i];
          const [x2, z2] = corners[(i + 1) % 4];
          push(x1, y, z1, x2, y, z2, c);
        }
      }
      for (const [x, z] of corners) push(x, ys[0], z, x, ys[1], z, c);
    }
    const seg = 16;
    for (const ci of this.circles) {
      const c = ci.enabled ? yellow : grey;
      for (let i = 0; i < seg; i++) {
        const a1 = (i / seg) * Math.PI * 2;
        const a2 = ((i + 1) / seg) * Math.PI * 2;
        for (const y of [0.05, ci.maxY]) {
          push(ci.x + Math.cos(a1) * ci.r, y, ci.z + Math.sin(a1) * ci.r,
            ci.x + Math.cos(a2) * ci.r, y, ci.z + Math.sin(a2) * ci.r, c);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, fog: false, transparent: true, opacity: 0.85 });
    const lines = new THREE.LineSegments(geo, mat);
    lines.renderOrder = 999;
    lines.name = 'debug-colliders';
    return lines;
  }
}

/** @param {{x:number,z:number}} p */
function pushOutOfBox(p, r, b) {
  const cx = Math.max(b.minX, Math.min(p.x, b.maxX));
  const cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
  const dx = p.x - cx;
  const dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2);
    p.x = cx + (dx / d) * r;
    p.z = cz + (dz / d) * r;
    return true;
  }
  // Centre is inside the box: push out along the shortest axis.
  const left = p.x - b.minX;
  const right = b.maxX - p.x;
  const back = p.z - b.minZ;
  const front = b.maxZ - p.z;
  const m = Math.min(left, right, back, front);
  if (m === left) p.x = b.minX - r;
  else if (m === right) p.x = b.maxX + r;
  else if (m === back) p.z = b.minZ - r;
  else p.z = b.maxZ + r;
  return true;
}

function pushOutOfCircle(p, r, c) {
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  const min = r + c.r;
  const d2 = dx * dx + dz * dz;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2);
  if (d < 1e-6) {
    p.x = c.x + min;
    return true;
  }
  p.x = c.x + (dx / d) * min;
  p.z = c.z + (dz / d) * min;
  return true;
}

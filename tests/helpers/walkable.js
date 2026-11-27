// Flood fill of the walkable area for a set of colliders (used by reachability tests).
import { PLAYER, MAP } from '../../src/world/layout.js';

const STEP = 0.25;

/**
 * @param {import('../../src/world/colliders.js').Colliders} colliders
 * @param {[number, number]} start [x, z]
 */
export function floodFill(colliders, start) {
  const X0 = MAP.minX - 1, X1 = MAP.maxX + 1, Z0 = MAP.minZ - 1, Z1 = MAP.maxZ + 1;
  const nx = Math.round((X1 - X0) / STEP) + 1;
  const nz = Math.round((Z1 - Z0) / STEP) + 1;
  const free = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const p = { x: X0 + i * STEP, z: Z0 + j * STEP };
      const q = colliders.resolveCircle({ ...p }, PLAYER.radius);
      free[i * nz + j] = Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.z - p.z) < 1e-6 ? 1 : 0;
    }
  }
  const cell = (x, z) => [Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP)];
  const reach = new Uint8Array(nx * nz);
  const [si, sj] = cell(start[0], start[1]);
  const startFree = free[si * nz + sj] === 1;
  if (startFree) {
    const queue = [[si, sj]];
    reach[si * nz + sj] = 1;
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const k = a * nz + b;
        if (!reach[k] && free[k]) {
          reach[k] = 1;
          queue.push([a, b]);
        }
      }
    }
  }
  const cells = function* () {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (reach[i * nz + j]) yield [X0 + i * STEP, Z0 + j * STEP];
  };
  return {
    startFree,
    /** Is there a reachable spot within `range` of (x, z) passing `filter`? */
    near(x, z, range = 2.0, filter = () => true) {
      for (const [px, pz] of cells()) if (Math.hypot(px - x, pz - z) <= range && filter(px, pz)) return true;
      return false;
    },
    /** Every reachable cell stays inside the map (small tolerance for the street mouth). */
    escapes() {
      for (const [x, z] of cells()) {
        if (!(x > MAP.minX - 0.5 && x < MAP.maxX + 0.5 && z > MAP.minZ - 0.01 && z < MAP.maxZ + 0.6)) return [x, z];
      }
      return null;
    },
  };
}

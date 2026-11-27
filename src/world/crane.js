// The dock crane (base, mast, cab, jib, counter-jib, lever). Shared by the
// past (working iron crane) and the present (freshly painted heritage crane).
import * as THREE from 'three';
import * as L from './layout.js';

/**
 * @param {import('./builder.js').StaticBuilder} b
 * @param {import('./colliders.js').Colliders} colliders
 * @param {{ stone: string, steel: string, cab: string, knob: string }} m material keys
 */
export function buildCraneStatic(b, colliders, m) {
  const C = L.CRANE;
  const B = C.base;
  b.box(m.stone, B.minX, B.maxX, 0, B.h, B.minZ, B.maxZ);
  colliders.addBox({ minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ, maxY: B.h, blocksCamera: true, tag: 'crane' });
  const [mx, mz] = C.mast;
  b.box(m.steel, mx - 0.55, mx + 0.55, B.h, C.cabY, mz - 0.55, mz + 0.55);
  // Cab: floor, roof, back walls, corner posts; open towards the wharf (south-east).
  const y = C.cabY;
  const x0 = mx - 1.3, x1 = mx + 1.3, z0 = mz - 1.3, z1 = mz + 1.3;
  b.box(m.cab, x0, x1, y, y + 0.2, z0, z1);
  b.box(m.cab, x0 - 0.1, x1 + 0.1, y + 2.4, y + 2.6, z0 - 0.1, z1 + 0.1);
  b.box(m.cab, x0, x0 + 0.15, y + 0.2, y + 2.4, z0, z1);
  b.box(m.cab, x0, x1, y + 0.2, y + 2.4, z0, z0 + 0.15);
  b.box(m.cab, x1 - 0.15, x1, y + 0.2, y + 1.1, z0, z1); // waist-high front
  b.box(m.cab, x0, x1, y + 0.2, y + 1.1, z1 - 0.15, z1);
  b.box(m.steel, x1 - 0.12, x1, y + 1.1, y + 2.4, z1 - 0.12, z1);
  // Jib from the cab roof out over the wharf; counter-jib with a weight behind.
  const [hx, hz] = C.hookOver;
  const root = [mx, C.jibY, mz];
  const tip = [hx, C.jibY + 0.6, hz];
  b.beam(m.steel, root, tip, 0.45, 0.55);
  const back = [mx - (hx - mx) * 0.22, C.jibY + 0.1, mz - (hz - mz) * 0.22];
  b.beam(m.steel, root, back, 0.45, 0.5);
  b.boxAt(m.steel, back[0], back[1] - 0.7, back[2], 1.4, 1.2, 1.4);
  // A-frame and tie rods.
  const apex = [mx, C.jibY + 3.2, mz];
  b.beam(m.steel, [mx, C.jibY + 0.3, mz], apex, 0.3);
  b.beam(m.steel, apex, tip, 0.07);
  b.beam(m.steel, apex, back, 0.07);
  // The lever on the east side of the base.
  const [lx, lz] = C.lever;
  b.boxAt(m.steel, lx, 0.5, lz, 0.18, 1.0, 0.18);
  b.beam(m.steel, [lx, 0.9, lz], [lx + 0.25, 1.45, lz - 0.2], 0.06);
  b.add(m.knob, new THREE.SphereGeometry(0.08, 8, 6), lx + 0.25, 1.48, lz - 0.2);
  colliders.addCircle({ x: lx, z: lz, r: 0.2, maxY: 1.2, tag: 'crane_lever' });
}

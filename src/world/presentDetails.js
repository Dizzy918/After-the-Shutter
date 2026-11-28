// Small things that ground today's wharf in a real London riverside (round-2
// item 21): a red-asphalt cycle lane with white edge lines, black litter bins
// by the benches, Sheffield-stand bike racks with parked bikes, steel bollards
// at the street entrance, manhole covers, and a houseboat moored below the quay.
// All static: merged into the present's draw calls by the builder.
import * as THREE from 'three';
import * as L from './layout.js';

export const BINS = [[-8.5, -7.6], [14.0, -7.6], [-4.5, 11.9], [10.6, 12.2]];
export const BIKE_STANDS = [[-2.2, 17.7], [-0.6, 17.7], [1.0, 17.7]];
export const STREET_BOLLARDS = [-3.2, -1.6, 1.6, 3.2];
const MANHOLES = [[3, -3], [-10, 4], [12.5, 10], [-1.5, 14]];
const CYCLE_LANE = { minZ: -13.9, maxZ: -11.5 };

/**
 * @param {import('./builder.js').StaticBuilder} b
 * @param {import('./colliders.js').Colliders} colliders
 */
export function buildPresentDetails(b, colliders) {
  // Cycle lane along the river walk.
  const C = CYCLE_LANE;
  b.box('cycleLane', -30, 30, 0, 0.012, C.minZ, C.maxZ);
  for (const z of [C.minZ + 0.08, C.maxZ - 0.08]) {
    for (let x = -29; x < 30; x += 2.2) b.box('lineWhite', x, x + 1.3, 0.012, 0.016, z - 0.05, z + 0.05);
  }
  // A painted bicycle symbol every 12 m (a wheel pair and a bar, as on the real thing).
  for (let x = -24; x < 26; x += 12) {
    const z = (C.minZ + C.maxZ) / 2;
    for (const dx of [-0.35, 0.35]) b.add('lineWhite', new THREE.RingGeometry(0.16, 0.2, 16).rotateX(-Math.PI / 2), x + dx, 0.017, z);
    b.box('lineWhite', x - 0.35, x + 0.35, 0.013, 0.017, z - 0.02, z + 0.02);
  }

  // Litter bins (black steel, gold band).
  for (const [x, z] of BINS) {
    b.cylinder('binBlack', x, 0.45, z, 0.26, 0.24, 0.9, 12);
    b.cylinder('binBlack', x, 0.95, z, 0.29, 0.29, 0.1, 12);
    b.cylinder('gold', x, 0.78, z, 0.265, 0.265, 0.05, 12);
    colliders.addCircle({ x, z, r: 0.3, maxY: 1, tag: 'bin' });
  }

  // Sheffield stands with two parked bikes.
  BIKE_STANDS.forEach(([x, z], i) => {
    b.beam('steel', [x, 0, z - 0.4], [x, 0.75, z - 0.4], 0.05);
    b.beam('steel', [x, 0, z + 0.4], [x, 0.75, z + 0.4], 0.05);
    b.beam('steel', [x, 0.75, z - 0.4], [x, 0.75, z + 0.4], 0.05);
    if (i !== 1) bike(b, x + 0.22, z, i ? 'bikeBlue' : 'bikeRed');
  });
  colliders.addBox({ minX: BIKE_STANDS[0][0] - 0.4, maxX: BIKE_STANDS[2][0] + 0.5, minZ: 16.9, maxZ: 18.5, maxY: 1, tag: 'bikes' });

  // Steel bollards where the street meets the plaza (no cars).
  for (const x of STREET_BOLLARDS) {
    b.cylinder('steel', x, 0.5, 19.0, 0.1, 0.1, 1.0, 12);
    b.cylinder('steel', x, 1.02, 19.0, 0.06, 0.1, 0.06, 12);
    colliders.addCircle({ x, z: 19.0, r: 0.12, maxY: 1, tag: 'bollard' });
  }

  // Manhole covers set into the paving.
  for (const [x, z] of MANHOLES) {
    b.cylinder('iron', x, 0.004, z, 0.36, 0.36, 0.012, 20);
    b.cylinder('steel', x, 0.009, z, 0.3, 0.3, 0.006, 20);
  }

  // A houseboat moored below the quay, west of the water taxi.
  const y = L.QUAY.waterY;
  const z0 = L.QUAY.z - 2.6;
  b.box('boatHull', -15, -3.5, y - 0.6, y + 0.75, z0 - 1.05, z0 + 1.05);
  b.box('boatCabin', -14, -5, y + 0.75, y + 2.0, z0 - 0.85, z0 + 0.85);
  b.box('slate', -14.1, -4.9, y + 2.0, y + 2.1, z0 - 0.92, z0 + 0.92);
  for (let x = -13.2; x < -5.5; x += 1.4) {
    b.box('glass', x, x + 0.8, y + 1.2, y + 1.7, z0 + 0.85, z0 + 0.87);
    b.box('glass', x, x + 0.8, y + 1.2, y + 1.7, z0 - 0.87, z0 - 0.85);
  }
  b.cylinder('binBlack', -6.2, y + 2.45, z0 - 0.3, 0.07, 0.07, 0.7, 8); // stove chimney
  // Plant pots and a bike on the roof, as people do.
  for (const x of [-13.3, -12.6, -7]) b.cylinder('planterTerracotta', x, y + 2.25, z0 + 0.5, 0.16, 0.12, 0.3, 8);
  for (const x of [-13.3, -12.6, -7]) b.add('leaf', new THREE.IcosahedronGeometry(0.22, 0), x, y + 2.5, z0 + 0.5);
}

/** A bicycle leaning in a stand (along Z), from simple parts. */
function bike(b, x, z, frame) {
  const wheel = () => new THREE.TorusGeometry(0.33, 0.025, 6, 20).rotateY(Math.PI / 2);
  b.add('rubber', wheel(), x, 0.35, z - 0.52);
  b.add('rubber', wheel(), x, 0.35, z + 0.52);
  b.beam(frame, [x, 0.35, z - 0.52], [x, 0.62, z - 0.05], 0.035);
  b.beam(frame, [x, 0.62, z - 0.05], [x, 0.65, z + 0.38], 0.035);
  b.beam(frame, [x, 0.35, z - 0.52], [x, 0.42, z + 0.05], 0.03);
  b.beam(frame, [x, 0.42, z + 0.05], [x, 0.65, z + 0.38], 0.035);
  b.beam(frame, [x, 0.42, z + 0.05], [x, 0.66, z - 0.12], 0.03);
  b.beam(frame, [x, 0.65, z + 0.38], [x, 0.35, z + 0.52], 0.03);
  b.beam('rubber', [x, 0.66, z - 0.12], [x, 0.72, z - 0.16], 0.03);
  b.boxAt('rubber', x, 0.74, z - 0.17, 0.1, 0.04, 0.24); // saddle
  b.beam('steel', [x, 0.65, z + 0.38], [x, 0.85, z + 0.42], 0.025);
  b.boxAt('rubber', x, 0.86, z + 0.42, 0.5, 0.03, 0.03); // handlebar
}

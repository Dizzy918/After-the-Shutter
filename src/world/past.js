// Builds the 1926 wharf (grey-box): ground, quay, river, buildings, skyline.
// Props, vehicles and interaction targets are in pastProps.js.
import * as THREE from 'three';
import { StaticBuilder } from './builder.js';
import { createPastMaterials } from './materials.js';
import { buildPastProps } from './pastProps.js';
import * as L from './layout.js';

/**
 * @param {import('./colliders.js').Colliders} colliders
 * @returns {{ root: THREE.Group, dynamic: ReturnType<typeof buildPastProps>, materials: ReturnType<typeof createPastMaterials> }}
 */
export function buildPast(colliders) {
  const mats = createPastMaterials();
  const b = new StaticBuilder(mats);
  const root = new THREE.Group();
  root.name = 'past';

  buildGround(b, colliders);
  buildWarehouse(b, colliders);
  buildPub(b, colliders);
  for (const bl of L.BUILDINGS) building(b, colliders, bl);
  buildMapEdges(b, colliders);
  const dynamic = buildPastProps(b, mats, colliders, root);

  root.add(b.build('past-static', { noShadow: ['water', 'windowLit', 'windowDark', 'chalk'] }));
  root.add(buildSkyline());
  return { root, dynamic, materials: mats };
}

function buildGround(b, colliders) {
  b.box('cobbles', -30, 30, -1, 0, L.QUAY.z, 45);
  // Granite quay: coping stones and the wall face down to the water.
  b.box('granite', -30, 30, -2.8, 0.08, L.QUAY.z - 0.6, L.QUAY.z + 0.4);
  b.box('water', -120, 120, -4, L.QUAY.waterY, -160, L.QUAY.z - 0.6);
  // Invisible wall at the quay (the lorry ignores colliders when it rolls).
  colliders.addBox({ minX: -30, maxX: 30, minZ: L.QUAY.z - 3, maxZ: L.QUAY.z + 0.2, maxY: 3, invisible: true, tag: 'quay' });
}

function buildWarehouse(b, colliders) {
  const W = L.WAREHOUSE;
  const D = W.door;
  const parts = [
    { minX: W.minX, maxX: W.maxX, minZ: W.minZ, maxZ: D.minZ, minY: 0, maxY: W.h },
    { minX: W.minX, maxX: W.maxX, minZ: D.maxZ, maxZ: W.maxZ, minY: 0, maxY: W.h },
    { minX: W.minX, maxX: D.bayBackX, minZ: D.minZ, maxZ: D.maxZ, minY: 0, maxY: W.h },
    { minX: D.bayBackX, maxX: W.maxX, minZ: D.minZ, maxZ: D.maxZ, minY: D.h, maxY: W.h }, // lintel over the doors
  ];
  for (const p of parts) {
    b.box('brickSoot', p.minX, p.maxX, p.minY, p.maxY, p.minZ, p.maxZ);
    colliders.addBox({ ...p, blocksCamera: true, tag: 'warehouse' });
  }
  roof(b, W.minX, W.maxX, W.minZ, W.maxZ, W.h);
  // Painted wall sign (art replaces it later) and the hoist arm above the doors.
  b.box('paintSign', W.maxX, W.maxX + 0.05, 9.6, 10.9, -7, 7);
  b.box('timber', W.maxX, W.maxX + 1.4, 10.2, 10.5, 0.85, 1.15);
  b.box('iron', W.maxX + 1.2, W.maxX + 1.24, 7.2, 10.2, 0.98, 1.02);
  // Windows on the east face, skipping the door zone.
  windowGrid(b, 'e', W, W.h, (y, z) => !(y < D.h + 1 && z > D.minZ - 0.8 && z < D.maxZ + 0.8));
}

function buildPub(b, colliders) {
  const P = L.PUB;
  b.box('brickRed', P.minX, P.maxX, 0, P.h, P.minZ, P.maxZ);
  colliders.addBox({ minX: P.minX, maxX: P.maxX, minZ: P.minZ, maxZ: P.maxZ, maxY: P.h, blocksCamera: true, tag: 'pub' });
  roof(b, P.minX, P.maxX, P.minZ, P.maxZ, P.h);
  const [dx, dz] = P.door;
  b.box('timber', dx - 0.06, dx, 0, 2.3, dz - 0.6, dz + 0.6);
  b.box('windowLit', dx - 0.07, dx - 0.02, 2.35, 2.75, dz - 0.55, dz + 0.55);
  // Hanging pub sign on a bracket beside the door.
  b.box('iron', dx - 1.1, dx, 3.3, 3.36, dz - 1.2, dz - 1.15);
  b.box('paintGreen', dx - 0.95, dx - 0.25, 2.45, 3.25, dz - 1.2, dz - 1.15);
  windowGrid(b, 'w', P, P.h, (y, z) => !(y < 3 && Math.abs(z - dz) < 1.4), 0.75);
  windowGrid(b, 'n', P, P.h, () => true, 0.75);
}

function building(b, colliders, bl) {
  b.box(bl.mat, bl.minX, bl.maxX, 0, bl.h, bl.minZ, bl.maxZ);
  colliders.addBox({ minX: bl.minX, maxX: bl.maxX, minZ: bl.minZ, maxZ: bl.maxZ, maxY: bl.h, blocksCamera: true, tag: bl.id });
  roof(b, bl.minX, bl.maxX, bl.minZ, bl.maxZ, bl.h);
  for (const face of bl.windows) windowGrid(b, face, bl, bl.h, () => true);
  // A couple of chimneys on the terraces.
  if (bl.mat === 'brickTerrace' && bl.maxX - bl.minX > 6) {
    for (let x = bl.minX + 2.5; x < bl.maxX - 1; x += 5) {
      b.boxAt('brickTerrace', x, bl.h + 1.1, (bl.minZ + bl.maxZ) / 2, 0.8, 1.6, 0.8);
    }
  }
}

function buildMapEdges(b, colliders) {
  const w = L.WEST_WALL;
  b.box('brickTerrace', w.minX, w.maxX, 0, w.h, w.minZ, w.maxZ);
  colliders.addBox({ minX: w.minX, maxX: w.maxX, minZ: w.minZ, maxZ: w.maxZ, maxY: w.h, tag: 'west_wall' });
  // Invisible safety walls just outside the playable area.
  const M = L.MAP;
  colliders.addBox({ minX: M.minX - 3, maxX: M.minX - 0.6, minZ: -30, maxZ: 45, invisible: true, tag: 'edge' });
  colliders.addBox({ minX: M.maxX + 0.6, maxX: M.maxX + 3, minZ: -30, maxZ: 45, invisible: true, tag: 'edge' });
  colliders.addBox({ minX: -30, maxX: 30, minZ: M.maxZ + 1.2, maxZ: M.maxZ + 4, invisible: true, tag: 'edge' });
}

function roof(b, minX, maxX, minZ, maxZ, h) {
  b.box('roof', minX - 0.25, maxX + 0.25, h, h + 0.35, minZ - 0.25, maxZ + 0.25);
}

/**
 * Window grid on one face of an axis-aligned building.
 * @param {(y:number, along:number) => boolean} keep
 * @param {number} litRatio share of windows lit warm
 */
function windowGrid(b, face, r, h, keep, litRatio = 0.35) {
  const alongX = face === 'n' || face === 's';
  const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const n = Math.floor((a1 - a0 - 1.6) / 2.6);
  if (n < 1) return;
  const step = (a1 - a0) / (n + 1);
  for (let y = 2; y + 1.4 < h - 0.6; y += 3) {
    for (let i = 1; i <= n; i++) {
      const a = a0 + i * step;
      if (!keep(y, a)) continue;
      const lit = hash(a, y, face.charCodeAt(0)) < litRatio;
      const mat = lit ? 'windowLit' : 'windowDark';
      const cy = y + 0.7;
      if (face === 'e') b.boxAt(mat, r.maxX + 0.03, cy, a, 0.08, 1.4, 1.0);
      else if (face === 'w') b.boxAt(mat, r.minX - 0.03, cy, a, 0.08, 1.4, 1.0);
      else if (face === 'n') b.boxAt(mat, a, cy, r.minZ - 0.03, 1.0, 1.4, 0.08);
      else b.boxAt(mat, a, cy, r.maxZ + 0.03, 1.0, 1.4, 0.08);
    }
  }
}

function hash(x, y, z) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Distant fog-coloured silhouettes (unlit, unfogged) so the fog has depth. */
function buildSkyline() {
  const mats = {
    near: new THREE.MeshBasicMaterial({ color: 0x353d46, fog: false }),
    far: new THREE.MeshBasicMaterial({ color: 0x3e4750, fog: false }),
  };
  const b = new StaticBuilder(mats);
  const ring = [
    { layer: 'near', from: [-70, -48], to: [70, -48], depth: 8 }, // south bank, across the river
    { layer: 'far', from: [-110, -80], to: [110, -80], depth: 10 },
    { layer: 'near', from: [-45, 60], to: [45, 60], depth: 8 },
    { layer: 'near', from: [-45, -30], to: [-45, 50], depth: 8 },
    { layer: 'near', from: [45, -30], to: [45, 50], depth: 8 },
  ];
  let seed = 1;
  const rnd = () => hash(seed++, 3.1, 7.7);
  for (const seg of ring) {
    const [x0, z0] = seg.from;
    const [x1, z1] = seg.to;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const count = Math.floor(len / 7);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const w = 5 + rnd() * 4;
      const h = 7 + rnd() * (seg.layer === 'far' ? 16 : 10);
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      b.boxAt(seg.layer, x, h / 2, z, alongX ? w : seg.depth, h, alongX ? seg.depth : w);
      if (rnd() < 0.45) b.boxAt(seg.layer, x + (rnd() - 0.5) * 3, h + 3, z, 0.9, 6, 0.9); // chimney
      if (rnd() < 0.06) b.add(seg.layer, new THREE.ConeGeometry(1.4, 12, 6), x, h + 6, z); // church spire
    }
  }
  const g = b.build('skyline', { noShadow: ['near', 'far'] });
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  return g;
}

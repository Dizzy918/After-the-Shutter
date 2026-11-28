// Builds the 1926 wharf (grey-box): ground, quay, river, buildings, skyline.
// Props, vehicles and interaction targets are in pastProps.js.
import * as THREE from 'three';
import { StaticBuilder } from './builder.js';
import { createPastMaterials } from './materials.js';
import { buildPastProps } from './pastProps.js';
import * as L from './layout.js';
import { windowGrid, hash } from './facade.js';
import { pitchedRoof, chimneyStacks, cornice, frontDoors, drainpipes } from './roofs.js';

/**
 * @param {import('./colliders.js').Colliders} colliders
 * @returns {{ root: THREE.Group, dynamic: ReturnType<typeof buildPastProps>, materials: ReturnType<typeof createPastMaterials>, chimneys: number[][], litWindows: any[] }}
 */
export function buildPast(colliders) {
  const mats = createPastMaterials();
  const b = new StaticBuilder(mats);
  const root = new THREE.Group();
  root.name = 'past';

  /** Chimney tops [x, y, z], for the smoke (world/vapour.js). */
  const chimneys = [];
  /** Lit windows, for passing silhouettes (world/life.js). */
  const litWindows = [];
  buildGround(b, colliders);
  buildWarehouse(b, colliders);
  buildPub(b, colliders, chimneys, litWindows);
  for (const bl of L.BUILDINGS) building(b, colliders, bl, chimneys, litWindows);
  buildMapEdges(b, colliders);
  const dynamic = buildPastProps(b, mats, colliders, root);

  root.add(b.build('past-static', { noShadow: ['water', 'windowLit', 'windowLitDim', 'windowDark', 'windowFrame', 'chalk'] }));
  root.add(buildSkyline(chimneys));
  return { root, dynamic, materials: mats, chimneys, litWindows };
}

function buildGround(b, colliders) {
  b.box('cobbles', -30, 30, -1, 0, L.QUAY.z, 45);
  // Granite quay: coping stones and the wall face down to the water.
  b.box('granite', -30, 30, -2.8, 0.08, L.QUAY.z - 0.6, L.QUAY.z + 0.4);
  // Just under the reflective surface (world/water.js); visible on its own in low quality.
  b.box('water', -120, 120, -4, L.QUAY.waterY - 0.08, -160, L.QUAY.z - 0.6);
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
  cornice(b, W, W.h);
  pitchedRoof(b, W, W.h, { wall: 'brickSoot', pitch: 3.2 });
  drainpipes(b, 'e', { ...W, minZ: W.minZ, maxZ: -1.6 }, W.h);
  drainpipes(b, 'e', { ...W, minZ: 3.6, maxZ: W.maxZ }, W.h);
  // Painted wall sign (art replaces it later) and the hoist arm above the doors.
  b.box('paintSign', W.maxX, W.maxX + 0.05, 9.6, 10.9, -7, 7);
  b.box('timber', W.maxX, W.maxX + 1.4, 10.2, 10.5, 0.85, 1.15);
  b.box('iron', W.maxX + 1.2, W.maxX + 1.24, 7.2, 10.2, 0.98, 1.02);
  // Windows on the east face, skipping the door zone.
  windowGrid(b, 'e', W, W.h, (y, z) => !(y < D.h + 1 && z > D.minZ - 0.8 && z < D.maxZ + 0.8));
}

function buildPub(b, colliders, chimneys, litWindows) {
  const P = L.PUB;
  b.box('brickRed', P.minX, P.maxX, 0, P.h, P.minZ, P.maxZ);
  colliders.addBox({ minX: P.minX, maxX: P.maxX, minZ: P.minZ, maxZ: P.maxZ, maxY: P.h, blocksCamera: true, tag: 'pub' });
  cornice(b, P, P.h);
  const pubRoof = pitchedRoof(b, P, P.h, { wall: 'brickRed', pitch: 2.8 });
  chimneys.push(...chimneyStacks(b, pubRoof, 'brickRed', 7));
  drainpipes(b, 'n', P, P.h);
  const [dx, dz] = P.door;
  b.box('timber', dx - 0.06, dx, 0, 2.3, dz - 0.6, dz + 0.6);
  b.box('windowLit', dx - 0.07, dx - 0.02, 2.35, 2.75, dz - 0.55, dz + 0.55);
  // Hanging pub sign on a bracket beside the door.
  b.box('iron', dx - 1.1, dx, 3.3, 3.36, dz - 1.2, dz - 1.15);
  b.box('paintGreen', dx - 0.95, dx - 0.25, 2.45, 3.25, dz - 1.2, dz - 1.15);
  windowGrid(b, 'w', P, P.h, (y, z) => !(y < 3 && Math.abs(z - dz) < 1.4), { litRatio: 0.75, collect: litWindows });
  windowGrid(b, 'n', P, P.h, () => true, { litRatio: 0.75, collect: litWindows });
}

function building(b, colliders, bl, chimneys, litWindows) {
  b.box(bl.mat, bl.minX, bl.maxX, 0, bl.h, bl.minZ, bl.maxZ);
  colliders.addBox({ minX: bl.minX, maxX: bl.maxX, minZ: bl.minZ, maxZ: bl.maxZ, maxY: bl.h, blocksCamera: true, tag: bl.id });
  // Victorian details: cornice and plinth, a slate roof, doors, drainpipes, chimney stacks.
  cornice(b, bl, bl.h);
  const r = pitchedRoof(b, bl, bl.h, { wall: bl.mat });
  for (const face of bl.windows) {
    windowGrid(b, face, bl, bl.h, () => true, { collect: litWindows });
    if (bl.mat === 'brickTerrace') frontDoors(b, face, bl);
    drainpipes(b, face, bl, bl.h);
  }
  if (bl.mat === 'brickTerrace') chimneys.push(...chimneyStacks(b, r, bl.mat));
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
 * Distant fog-coloured silhouettes (unlit, unfogged) so the fog has depth:
 * terraces with pitched roofs, chimney stacks, the odd church spire or
 * warehouse, and a scatter of lamp-lit windows facing the wharf.
 */
function buildSkyline(chimneys) {
  const mats = {
    near: new THREE.MeshBasicMaterial({ color: 0x2c333b, fog: false }),
    far: new THREE.MeshBasicMaterial({ color: 0x39424b, fog: false }),
    lit: new THREE.MeshBasicMaterial({ color: 0x7a5a30, fog: false }),
    litFar: new THREE.MeshBasicMaterial({ color: 0x5a4a38, fog: false }),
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
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    // Which way the frontage faces: towards the wharf.
    const nx = alongX ? 0 : -Math.sign(x0);
    const nz = alongX ? -Math.sign(z0) : 0;
    const lit = seg.layer === 'near' ? 'lit' : 'litFar';
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const w = 5 + rnd() * 4;
      const h = 7 + rnd() * (seg.layer === 'far' ? 16 : 10);
      const warehouse = rnd() < 0.15;
      b.boxAt(seg.layer, x, h / 2, z, alongX ? w : seg.depth, h, alongX ? seg.depth : w);
      // Roof: a pitched ridge along the street (terraces) or a flat parapet (warehouses).
      if (warehouse) b.boxAt(seg.layer, x, h + 0.4, z, alongX ? w + 0.2 : seg.depth + 0.2, 0.8, alongX ? seg.depth + 0.2 : w + 0.2);
      else {
        const half = seg.depth / 2;
        const pitch = half * (0.55 + rnd() * 0.3);
        const prism = new THREE.CylinderGeometry(1, 1, w + 0.3, 3, 1);
        prism.rotateZ(Math.PI / 2); // axis along X, one edge up
        prism.rotateX(-Math.PI / 2); // ridge on top
        prism.scale(1, pitch / 1.5, half / 0.866);
        if (!alongX) prism.rotateY(Math.PI / 2);
        b.add(seg.layer, prism, x, h + pitch / 3, z);
      }
      if (rnd() < 0.45) {
        const cx = x + (alongX ? (rnd() - 0.5) * 3 : 0);
        const cz = z + (alongX ? 0 : (rnd() - 0.5) * 3);
        b.boxAt(seg.layer, cx, h + 2.5, cz, alongX ? 1.4 : 0.8, 5, alongX ? 0.8 : 1.4); // chimney stack
        if (seg.layer === 'near') chimneys.push([cx, h + 5.5, cz]);
      }
      if (rnd() < 0.05) {
        b.boxAt(seg.layer, x, h + 4, z, 3, 8, 3); // church tower
        b.add(seg.layer, new THREE.ConeGeometry(1.9, 12, 4).rotateY(Math.PI / 4), x, h + 14, z); // spire
      }
      // Lamp-lit windows on the frontage: a few per building, most of them dark.
      const floors = Math.floor((h - 2) / 3);
      const cols = Math.floor(w / 2.2);
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() > 0.16) continue;
          const a = (c + 0.5) / cols - 0.5;
          const wx = x + (alongX ? a * w : nx * (seg.depth / 2 + 0.02));
          const wz = z + (alongX ? nz * (seg.depth / 2 + 0.02) : a * w);
          const wy = 2.2 + f * 3;
          b.boxAt(lit, wx, wy, wz, alongX ? 0.8 : 0.05, 1.2, alongX ? 0.05 : 0.8);
        }
      }
    }
  }
  const g = b.build('skyline', { noShadow: ['near', 'far', 'lit', 'litFar'] });
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  return g;
}

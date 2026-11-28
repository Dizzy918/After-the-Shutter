// 1926 props: crane, lorry, carts, lamps, bollards, cargo, the press camera,
// and the interaction targets. Static parts go into the shared StaticBuilder;
// things that move later (lorry, crane load, doors, tripod, physics props)
// are their own small groups, returned as `dynamic`.
import * as THREE from 'three';
import { StaticBuilder } from './builder.js';
import * as L from './layout.js';
import { buildCraneStatic } from './crane.js';
import { fittedGeometry, modelGeometry, vertexColourMaterial } from '../core/models.js';

/** Dim, sooty 1926 versions of the props' colours. */
const OLD = { __tint: 0x8a8078 };

/**
 * @param {StaticBuilder} b
 * @param {Record<string, THREE.Material>} mats
 * @param {import('./colliders.js').Colliders} colliders
 * @param {THREE.Group} root
 */
export function buildPastProps(b, mats, colliders, root) {
  buildBollards(b, colliders);
  buildLamps(b, colliders);
  buildCraneStatic(b, colliders, { stone: 'granite', steel: 'iron', cab: 'paintGreen', knob: 'paintRed' });
  buildBarge(b);
  buildCarts(b, colliders);
  buildCargo(b, colliders);
  buildSmallTargets(b, colliders);

  const dynamic = {
    lorry: buildLorry(mats, colliders),
    craneLoad: buildCraneLoad(mats),
    doors: buildWarehouseDoors(mats, colliders),
    tripod: buildTripod(mats),
    ...buildPhysicsProps(mats, colliders),
  };
  root.add(dynamic.lorry, dynamic.craneLoad, dynamic.doors.group, dynamic.tripod.group, dynamic.barrel, ...dynamic.smallCrates);
  return dynamic;
}

function buildBollards(b, colliders) {
  const Q = L.QUAY;
  const [g0, g1] = Q.bollardGap;
  for (let x = -18.75; x <= 18.75; x += Q.bollardSpacing) {
    if (x >= g0 && x <= g1) continue;
    b.cylinder('iron', x, 0.38, Q.bollardZ, 0.15, 0.18, 0.75, 8);
    b.cylinder('iron', x, 0.78, Q.bollardZ, 0.21, 0.21, 0.08, 8);
    colliders.addCircle({ x, z: Q.bollardZ, r: 0.2, maxY: 0.8, tag: 'bollard' });
  }
}

function buildLamps(b, colliders) {
  const H = L.LAMP_HEIGHT;
  for (const [x, z] of L.GAS_LAMPS) {
    if (b.model(modelGeometry('gas_lamp', { __tint: 0x707070 }), x, 0, z)) {
      b.boxAt('windowLit', x, H, z, 0.16, 0.26, 0.16); // the flame glow inside the lantern
      colliders.addCircle({ x, z, r: 0.18, maxY: H, tag: 'lamp' });
      continue;
    }
    b.cylinder('iron', x, 0.15, z, 0.16, 0.2, 0.3, 8);
    b.cylinder('iron', x, H / 2, z, 0.06, 0.08, H - 0.2, 6);
    b.boxAt('windowLit', x, H, z, 0.28, 0.42, 0.28);
    b.add('iron', new THREE.ConeGeometry(0.26, 0.25, 4), x, H + 0.33, z, 0, Math.PI / 4, 0);
    colliders.addCircle({ x, z, r: 0.18, maxY: H, tag: 'lamp' });
  }
}

function buildBarge(b) {
  const B = L.BARGE;
  const y = L.QUAY.waterY;
  const hull = fittedGeometry('barge', B.maxZ - B.minZ, 2.4, B.maxX - B.minX, OLD);
  if (b.model(hull, (B.minX + B.maxX) / 2, y - 1.0, (B.minZ + B.maxZ) / 2, Math.PI / 2)) {
    b.cylinder('timber', B.minX + 4, y + 4.5, (B.minZ + B.maxZ) / 2, 0.12, 0.15, 7, 6); // mast
    b.model(fittedGeometry('sacks', 1.4, 0.55, 1.2, OLD), B.minX + 7, y + 0.6, (B.minZ + B.maxZ) / 2, 0.3);
    b.beam('timberLight', [3, y + 1.08, B.maxZ - 0.3], [3, 0.1, L.QUAY.z + 0.2], 0.7, 0.06);
    return;
  }
  b.box('timber', B.minX, B.maxX, y - 0.7, y + 1.0, B.minZ, B.maxZ);
  b.box('timberLight', B.minX + 0.2, B.maxX - 0.2, y + 1.0, y + 1.05, B.minZ + 0.2, B.maxZ - 0.2);
  b.box('timber', B.maxX - 2.5, B.maxX - 0.6, y + 1.05, y + 2.4, B.minZ + 0.8, B.maxZ - 0.8); // cabin
  b.cylinder('timber', B.minX + 4, y + 4.5, (B.minZ + B.maxZ) / 2, 0.12, 0.15, 7, 6); // mast
  for (let i = 0; i < 8; i++) {
    const x = B.minX + 1.5 + (i % 4) * 1.6;
    const z = B.minZ + 1.2 + Math.floor(i / 4) * 1.4;
    b.boxAt('sacks', x, y + 1.25, z, 1.1, 0.4, 0.8, i * 0.3);
  }
  // Gangplank up to the quay.
  b.beam('timberLight', [3, y + 1.08, B.maxZ - 0.3], [3, 0.1, L.QUAY.z + 0.2], 0.7, 0.06);
}

/** Wooden cart in local coordinates (long axis = local X, shafts towards +X). */
function cart(b, x, z, rotY, { deckY = 0.9, len = 2.6, width = 1.5, shafts = true } = {}) {
  // The model is long along its Z; turn it so its length lies along local X.
  const geo = fittedGeometry('cart', width, deckY + 0.05, len, OLD);
  if (geo) {
    b.withTransform(x, 0, z, rotY, () => {
      b.model(geo, 0, 0, 0, Math.PI / 2);
      if (shafts) for (const s of [-1, 1]) b.beam('timber', [len / 2 - 0.1, deckY - 0.3, s * 0.45], [len / 2 + 1.8, deckY - 0.4, s * 0.4], 0.08);
    });
    return;
  }
  b.withTransform(x, 0, z, rotY, () => {
    b.boxAt('timberLight', 0, deckY - 0.05, 0, len, 0.1, width);
    b.boxAt('timber', 0, deckY + 0.2, width / 2 - 0.04, len, 0.3, 0.08);
    b.boxAt('timber', 0, deckY + 0.2, -width / 2 + 0.04, len, 0.3, 0.08);
    b.boxAt('timber', -len / 2 + 0.04, deckY + 0.2, 0, 0.08, 0.3, width);
    const r = deckY * 0.55;
    for (const s of [-1, 1]) {
      b.cylinder('timber', 0, r, s * (width / 2 + 0.1), r, r, 0.1, 12, Math.PI / 2);
      if (shafts) b.beam('timber', [len / 2, deckY - 0.25, s * 0.45], [len / 2 + 1.8, deckY - 0.35, s * 0.4], 0.08);
    }
    b.boxAt('timber', 0, r, 0, 0.1, 0.1, width + 0.2); // axle
    if (shafts) b.boxAt('timber', len / 2 - 0.2, (deckY - 0.1) / 2, 0, 0.08, deckY - 0.1, 0.08); // prop leg
  });
}

function buildCarts(b, colliders) {
  const P = L.PHOTOGRAPHER_CART;
  cart(b, P.x, P.z, 0, { deckY: P.deckY, len: P.len, width: P.width });
  colliders.addBox({ minX: P.x - P.len / 2, maxX: P.x + P.len / 2, minZ: P.z - P.width / 2, maxZ: P.z + P.width / 2, maxY: 1.1, tag: 'photographer_cart' });

  const [hx, hz] = L.HORSE.cart;
  cart(b, hx, hz, Math.PI / 2); // shafts point north, towards the horse
  colliders.addBox({ minX: hx - 0.8, maxX: hx + 0.8, minZ: hz - 1.3, maxZ: hz + 1.3, maxY: 1.1, tag: 'horse_cart' });

  // The barricade across the street exit: a cart, crates and a barrel.
  const R = L.BARRICADE;
  cart(b, -1.6, R.z, 0.08, { shafts: false });
  b.boxAt('crate', 1.6, 0.45, R.z, 0.9, 0.9, 0.9, 0.2);
  b.boxAt('crate', 2.5, 0.45, R.z + 0.1, 0.9, 0.9, 0.9, -0.15);
  b.boxAt('crate', 2.0, 1.25, R.z, 0.7, 0.7, 0.7, 0.4);
  b.cylinder('timber', 3.5, 0.45, R.z - 0.2, 0.35, 0.35, 0.9, 10);
  colliders.addBox({ minX: R.minX, maxX: R.maxX, minZ: R.z - 0.8, maxZ: R.z + 0.8, maxY: 1.5, tag: 'barricade' });
}

function buildCargo(b, colliders) {
  for (const s of L.CARGO_STACKS) {
    b.boxAt('crate', s.x, s.h * 0.35, s.z, s.w, s.h * 0.7, s.d);
    b.boxAt('crate', s.x + 0.1, s.h * 0.85, s.z - 0.05, s.w * 0.6, s.h * 0.3, s.d * 0.7, 0.1);
    colliders.addBox({ minX: s.x - s.w / 2, maxX: s.x + s.w / 2, minZ: s.z - s.d / 2, maxZ: s.z + s.d / 2, maxY: s.h, blocksCamera: true, tag: 'cargo' });
  }
  // Flour sacks where the dog sleeps.
  const D = L.DOG_SACKS;
  const sackPile = fittedGeometry('sacks', D.w, D.h, D.d, OLD);
  if (sackPile) b.model(sackPile, D.x, 0, D.z);
  else for (let i = 0; i < 4; i++) {
    b.boxAt('sacks', D.x - 0.45 + (i % 2) * 0.9, 0.15, D.z - 0.3 + Math.floor(i / 2) * 0.6, 0.85, 0.3, 0.55, i * 0.2);
  }
  if (!sackPile) b.boxAt('sacks', D.x, 0.45, D.z, 1.1, 0.3, 0.7, 0.1);
  colliders.addBox({ minX: D.x - D.w / 2, maxX: D.x + D.w / 2, minZ: D.z - D.d / 2, maxZ: D.z + D.d / 2, maxY: D.h, tag: 'dog_sacks' });
  // Gin crates in the warehouse bay (seen when the doors open).
  const W = L.WAREHOUSE;
  for (let i = 0; i < 4; i++) {
    const z = W.door.minZ + 0.5 + i * 0.85;
    b.boxAt('crate', W.door.bayBackX + 0.5, 0.4, z, 0.8, 0.8, 0.8);
    if (i % 2 === 0) b.boxAt('crate', W.door.bayBackX + 0.5, 1.2, z + 0.4, 0.8, 0.8, 0.8);
  }
}

function buildSmallTargets(b, colliders) {
  // Kearney's speaking crates and the crate with his notes.
  const S = L.SPEAKER_CRATES;
  b.boxAt('crate', S.x, S.h * 0.25, S.z, 1.4, S.h / 2, 1.4);
  b.boxAt('crate', S.x, S.h * 0.75, S.z, 1.2, S.h / 2, 1.2, 0.12);
  colliders.addBox({ minX: S.x - 0.7, maxX: S.x + 0.7, minZ: S.z - 0.7, maxZ: S.z + 0.7, maxY: S.h, tag: 'speaker_crates' });
  const N = L.NOTES_CRATE;
  b.boxAt('crate', N.x, N.size / 2, N.z, N.size, N.size, N.size, 0.3);
  colliders.addBox({ minX: N.x - 0.45, maxX: N.x + 0.45, minZ: N.z - 0.45, maxZ: N.z + 0.45, maxY: N.size, tag: 'notes_crate' });
  // Horse post.
  const [px, pz] = L.HORSE.post;
  b.cylinder('timber', px, 0.65, pz, 0.09, 0.11, 1.3, 8);
  b.add('brass', new THREE.TorusGeometry(0.1, 0.025, 6, 12), px + 0.1, 1.0, pz, 0, 0, Math.PI / 2);
  colliders.addCircle({ x: px, z: pz, r: 0.15, maxY: 1.3, tag: 'horse_post' });
  // Chalk X on the cobbles: the pose mark.
  const [mx, mz] = L.POSE_MARK;
  b.boxAt('chalk', mx, 0.006, mz, 0.95, 0.012, 0.08, Math.PI / 4);
  b.boxAt('chalk', mx, 0.007, mz, 0.95, 0.012, 0.08, -Math.PI / 4);
}

/**
 * Period livery for the CC-BY lorry (its own colours are toy-bright): a
 * Brunswick-green box body with a cream sign panel and gold coach line, a
 * black canvas roof, black chassis and wings, brass lamps, dull nickel.
 */
const LORRY_PAINT = {
  __desat: 0.25,
  __tint: 0x9a9890,
  mat19: 0x2a4636, // box body
  mat4: 0x1d3328, // panels and trim
  mat3: 0x7a6440, // sign-writing (dull gold)
  mat24: 0x1e2428, // window glass (the model's is a bright translucent white)
  mat5: 0xa8843a, // coach line
  mat8: 0x34312d, // canvas roof
  mat18: 0x8a6a30, // lamps
  mat15: 0x5a5c5c, // bumpers, radiator shell
  mat16: 0x1a1b1c, // chassis, wings
  mat20: 0x4a3524, // timber
};
/** Wheel centres in the fitted model (found from its tyre vertices); x = tyre centre. */
const LORRY_WHEELS = [
  { x: 0.87, y: 0.5, z: 2.15, r: 0.5 },
  { x: -0.87, y: 0.5, z: 2.15, r: 0.5 },
  { x: 0.9, y: 0.52, z: -1.67, r: 0.52 },
  { x: -0.88, y: 0.52, z: -1.67, r: 0.52 },
];
const LORRY_SPARE = { x: -0.93, y: 1.61, z: -1.77, r: 0.46 };

/**
 * Drop the model's own (octagonal, stretched) wheels: every triangle whose
 * centre sits inside a wheel's disc on the outside of the chassis.
 * @param {THREE.BufferGeometry} geo indexed
 */
function stripWheels(geo, wheels) {
  const P = geo.attributes.position;
  const idx = geo.index.array;
  const keep = [];
  const c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(P, idx[i + k]));
    c.multiplyScalar(1 / 3);
    const inWheel = wheels.some((w) => Math.abs(c.x) > 0.6 && Math.sign(c.x) === Math.sign(w.x) && ((c.y - w.y) / (w.r * 0.98)) ** 2 + ((c.z - w.z) / (w.r * 1.22)) ** 2 < 1);
    if (!inWheel) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
}

/**
 * A 1920s artillery wheel, axis along X: solid rubber tyre, painted felloe,
 * ten wooden spokes, iron hub with a brass cap. Its own group so it can spin.
 */
function spokedWheel(mats, r) {
  const b = new StaticBuilder(mats);
  b.add('tyre', new THREE.TorusGeometry(r - 0.075, 0.075, 10, 36).rotateY(Math.PI / 2).scale(1.5, 1, 1));
  b.add('paintRed', new THREE.TorusGeometry(r - 0.16, 0.035, 6, 36).rotateY(Math.PI / 2).scale(1.6, 1, 1));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.beam('paintRed', [0, Math.cos(a) * 0.1, Math.sin(a) * 0.1], [0, Math.cos(a) * (r - 0.17), Math.sin(a) * (r - 0.17)], 0.05, 0.045);
  }
  b.cylinder('iron', 0, 0, 0, 0.1, 0.1, 0.22, 14, 0, Math.PI / 2);
  b.cylinder('brass', 0, 0, 0, 0.055, 0.055, 0.27, 12, 0, Math.PI / 2);
  return b.build('lorryWheel');
}

function buildLorry(mats, colliders) {
  const Lr = L.LORRY;
  const b = new StaticBuilder(mats);
  const hl = Lr.length / 2;
  const hw = Lr.width / 2;
  const model = fittedGeometry('lorry_1920s', Lr.width, 2.9, Lr.length, LORRY_PAINT);
  if (model) {
    const g = new THREE.Group();
    g.name = 'lorry';
    stripWheels(model, [...LORRY_WHEELS, LORRY_SPARE]);
    const mesh = new THREE.Mesh(model, vertexColourMaterial);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
    // Round spoked wheels in place of the model's octagons; the road wheels spin as it rolls.
    g.userData.wheels = LORRY_WHEELS.map((w) => {
      const wheel = spokedWheel(mats, w.r);
      wheel.position.set(w.x, w.y, w.z);
      g.add(wheel);
      return wheel;
    });
    const spare = spokedWheel(mats, LORRY_SPARE.r);
    spare.position.set(LORRY_SPARE.x, LORRY_SPARE.y, LORRY_SPARE.z);
    g.add(spare);
    g.userData.wheelRadius = LORRY_WHEELS[0].r;
    g.position.set(Lr.x, 0, Lr.z);
    colliders.addBox({ minX: Lr.x - hw, maxX: Lr.x + hw, minZ: Lr.z - hl, maxZ: Lr.z + hl, maxY: 2.5, blocksCamera: true, tag: 'lorry' });
    return g;
  }
  b.box('iron', -hw + 0.15, hw - 0.15, 0.45, 0.75, -hl, hl); // chassis
  b.box('timberLight', -hw, hw, 0.75, 0.9, -hl, 1.2); // flatbed
  b.box('timber', -hw, -hw + 0.08, 0.9, 1.3, -hl, 1.2);
  b.box('timber', hw - 0.08, hw, 0.9, 1.3, -hl, 1.2);
  b.box('timber', -hw, hw, 0.9, 1.3, -hl, -hl + 0.08);
  b.box('paintGreen', -hw + 0.1, hw - 0.1, 0.75, 2.5, 1.3, 2.4); // cab
  b.box('windowDark', -hw + 0.3, hw - 0.3, 1.7, 2.3, 2.38, 2.42);
  b.box('paintGreen', -0.7, 0.7, 0.75, 1.6, 2.4, hl); // bonnet
  b.box('iron', -0.6, 0.6, 0.8, 1.5, hl, hl + 0.06); // radiator
  for (const z of [-hl + 0.9, hl - 0.9]) {
    for (const s of [-1, 1]) b.cylinder('iron', s * (hw - 0.05), 0.45, z, 0.45, 0.45, 0.25, 12, 0, Math.PI / 2);
  }
  for (let i = 0; i < 6; i++) b.boxAt('sacks', -0.5 + (i % 2), 1.1, -2.3 + Math.floor(i / 2) * 1.1, 0.9, 0.35, 0.7, i * 0.15);
  const g = b.build('lorry');
  g.position.set(Lr.x, 0, Lr.z);
  colliders.addBox({ minX: Lr.x - hw, maxX: Lr.x + hw, minZ: Lr.z - hl, maxZ: Lr.z + hl, maxY: 2.5, blocksCamera: true, tag: 'lorry' });
  return g;
}

function buildCraneLoad(mats) {
  const C = L.CRANE;
  const b = new StaticBuilder(mats);
  const top = C.jibY + 0.35;
  b.beam('iron', [0, top, 0], [0, C.crateY + 0.95, 0], 0.04);
  b.add('iron', new THREE.TorusGeometry(0.14, 0.04, 6, 10), 0, C.crateY + 0.85, 0);
  for (const s of [-1, 1]) b.beam('iron', [0, C.crateY + 0.75, 0], [s * 0.5, C.crateY + 0.6, 0], 0.03);
  b.boxAt('crate', 0, C.crateY, 0, 1.2, 1.2, 1.2);
  const g = b.build('crane_load');
  g.position.set(C.hookOver[0], 0, C.hookOver[1]);
  return g;
}

function buildWarehouseDoors(mats, colliders) {
  const W = L.WAREHOUSE;
  const D = W.door;
  const group = new THREE.Group();
  group.name = 'warehouse_doors';
  const width = (D.maxZ - D.minZ) / 2;
  const mk = (hingeZ, dir) => {
    const pivot = new THREE.Group();
    pivot.position.set(W.maxX + 0.06, 0, hingeZ);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, D.h - 0.05, width - 0.02), mats.timber);
    leaf.position.set(0, (D.h - 0.05) / 2, dir * width / 2);
    leaf.castShadow = leaf.receiveShadow = true;
    pivot.add(leaf);
    group.add(pivot);
    return pivot;
  };
  const left = mk(D.minZ, 1);
  const right = mk(D.maxZ, -1);
  colliders.addBox({ minX: W.maxX - 0.6, maxX: W.maxX + 0.1, minZ: D.minZ, maxZ: D.maxZ, maxY: D.h, blocksCamera: true, tag: 'warehouse_doors' });
  return { group, left, right };
}

function buildTripod(mats) {
  const T = L.CAMERA_TRIPOD;
  const b = new StaticBuilder(mats);
  const h = T.lensY - T.baseY;
  // camera_tripod.glb: lens centre at y 1.18, front at z 0.40, x −0.04 (MANIFEST.md).
  // ×1.1 and a 4 cm shift put it on the photo lens below (0, h, 0.45).
  const model = modelGeometry('camera_tripod', { __tint: 0xe0d4c0 });
  if (model) {
    model.scale(1.1, 1.1, 1.1).translate(0.044, 0, 0);
    b.model(model);
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      b.beam('timberLight', [0, h - 0.1, 0], [Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45], 0.04);
    }
    b.boxAt('timberLight', 0, h, -0.05, 0.32, 0.32, 0.36);
    b.boxAt('iron', 0, h, 0.2, 0.26, 0.26, 0.22);
    b.cylinder('brass', 0, h, 0.37, 0.08, 0.08, 0.14, 12, Math.PI / 2);
  }
  const group = b.build('photographer_camera');
  group.position.set(T.x, T.baseY, T.z);
  group.rotation.y = Math.atan2(T.lookAt[0] - T.x, T.lookAt[1] - T.z);
  // Where the photo camera sits (Phase 5 renders the photograph from here).
  const lens = new THREE.Object3D();
  lens.name = 'lens';
  lens.position.set(0, h, 0.45);
  group.add(lens);
  return { group, lens };
}

function buildPhysicsProps(mats, colliders) {
  const [bx, bz] = L.BARREL;
  const barrelGeo = fittedGeometry('barrel', 0.68, 0.9, 0.68, OLD)?.translate(0, -0.45, 0);
  const barrel = barrelGeo
    ? new THREE.Mesh(barrelGeo, vertexColourMaterial)
    : new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.9, 12), mats.timber);
  barrel.position.set(bx, 0.45, bz);
  barrel.castShadow = barrel.receiveShadow = true;
  barrel.name = 'barrel';
  // No custom collider: the barrel is a cannon-es body the player can shove (physics.js).

  const [cx, cz] = L.SMALL_CRATE_STACK;
  const s = 0.6;
  const spots = [[-s, 0, 0], [0, 0, 0], [s, 0, 0], [-s / 2, 1, 0], [s / 2, 1, 0]];
  const model = fittedGeometry('crate_small', s * 0.96, s * 0.96, s * 0.96, { __tint: 0xd0c0a8 })?.translate(0, -s * 0.48, 0);
  const geo = model ?? new THREE.BoxGeometry(s * 0.96, s * 0.96, s * 0.96);
  const smallCrates = spots.map(([dx, row, dz], i) => {
    const m = new THREE.Mesh(geo, model ? vertexColourMaterial : mats.crate);
    m.position.set(cx + dx, s / 2 + row * s, cz + dz);
    m.rotation.y = (i % 3) * 0.12;
    m.castShadow = m.receiveShadow = true;
    m.name = `small_crate_${i}`;
    return m;
  });
  return { barrel, smallCrates };
}

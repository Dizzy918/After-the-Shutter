// The present day: the same wharf, bright and clean (GAME_DESIGN §5.3).
// Built once as a baseline; endings toggle named dressing groups on top
// (Phase 5). `docks_never_closed` hides the baseline flats and towers.
import * as THREE from 'three';
import { StaticBuilder } from './builder.js';
import { Colliders } from './colliders.js';
import { createPresentMaterials, applyTextures, scrollTextures } from './materials.js';
import { fittedGeometry } from '../core/models.js';
import { skylineStrip } from './skyline.js';
import { createWater } from './water.js';
import { createLife } from './life.js';
import { createPresentSky } from './sky.js';
import { buildPresentDetails } from './presentDetails.js';
import { buildTrees } from './trees.js';
import { addPresentSigns } from './signs.js';
import { buildCraneStatic } from './crane.js';
import { windowGrid, hash } from './facade.js';
import { buildBooth } from './booth.js';
import { createPresentLighting } from './lighting.js';
import { createAmbientWalkers, PRESENT_ROUTES } from '../npc/ambient.js';
import { DRESSING_A } from './dressingA.js';
import { DRESSING_B } from './dressingB.js';
import { buildPlaque } from './plaque.js';

const BUILDERS = { ...DRESSING_A, ...DRESSING_B };
import * as L from './layout.js';

/** Colours for the converted terraces (keyed by layout building id). */
const FACADES = {
  terrace_sw: 'render', terrace_s: 'stock', terrace_se: 'brickClean', alley_shed: 'renderGrey',
  alley_end: 'stockGrey', east_shed: 'towerGlass', street_w: 'stock', street_e: 'render',
};
const AWNINGS = ['awningRed', 'awningTeal'];

export const PLANTERS = [[-7, -9], [15.5, -9], [-6, 13.2], [13, 0], [-2, -9.5]];
const BENCHES = [[-7, -7.6, 0], [15.5, -7.6, 0], [-6, 11.8, Math.PI]];
const CAFE_TABLES = [[8.8, 8.3], [8.8, 13.2], [8.8, 15.4]];
const KIOSK = { x: 6.5, z: 15.8, w: 2.2, d: 1.8 };
const HERITAGE_BOLLARDS = [-16.25, -8.75, 13.75, 18.75];

/** @param {{ data: any }} game */
export function createPresentWorld(game) {
  const scene = new THREE.Scene();
  scene.name = 'present';
  const colliders = new Colliders();
  const mats = createPresentMaterials();
  const scrolling = applyTextures(mats, game.assets ?? null);
  const b = new StaticBuilder(mats);

  buildGroundAndRiver(b, colliders);
  buildCraneStatic(b, colliders, { stone: 'stone', steel: 'craneRed', cab: 'craneRed', knob: 'gold' });
  b.box('gold', L.CRANE.base.maxX, L.CRANE.base.maxX + 0.03, 0.55, 0.95, -15.3, -14.7); // heritage info plate
  buildPub(b, colliders);
  for (const bl of L.BUILDINGS) buildShopBlock(b, colliders, bl);
  const streetTrees = buildStreetFurniture(b, colliders);
  buildPresentDetails(b, colliders);
  scene.add(b.build('present-static', { noShadow: ['water', 'railGlass'] }));
  if (streetTrees?.leaves) scene.add(streetTrees.leaves);
  const strip = skylineStrip(game.assets ?? null, 'assets/images/skyline_present.png', { z: -135, width: 300, aspect: 1024 / 377, y: -4, fog: true });
  if (strip) scene.add(strip);
  addPresentSigns(scene, game.assets ?? null);
  // The bright, reflective river of today.
  const water = createWater(scene, {
    y: L.QUAY.waterY, minX: -120, maxX: 120, minZ: -160, maxZ: L.QUAY.z - 0.6,
    colour: 0x1d4c5e, sun: 0xfff0d8, sunDir: [0.36, 0.76, 0.52], distortion: 0.45, waveScale: 3,
  });

  // Groups that endings can hide or swap (names match data/endings.json → dressing).
  const groups = {
    baseline_flats: buildFlats(mats, colliders),
    baseline_towers: buildTowers(mats),
  };
  for (const g of Object.values(groups)) scene.add(g);
  scene.add(buildMidRise(mats));

  const booth = buildBooth();
  scene.add(booth.group);
  colliders.addCircle({ x: L.BOOTH[0], z: L.BOOTH[1], r: booth.radius, maxY: 3, tag: 'booth' });
  // The camera only raycasts boxes: give the booth a camera-only box so the view never ends up behind it.
  const br = booth.radius * 0.8;
  colliders.addBox({ minX: L.BOOTH[0] - br, maxX: L.BOOTH[0] + br, minZ: L.BOOTH[1] - br, maxZ: L.BOOTH[1] + br, maxY: 3.6, blocksCamera: true, blocksMovement: false, tag: 'booth' });

  const lighting = createPresentLighting(scene);
  // A real sky with the sun where the shadow light is, drifting clouds, and reflections of it.
  const sky = typeof document !== 'undefined' ? createPresentSky(scene, game.renderer ?? null, lighting.sun.position) : null;
  const walkers = createAmbientWalkers(scene, colliders, PRESENT_ROUTES, game.speech ?? null);
  const life = createLife('present', scene); // gulls, a river clipper

  const warned = new Set();
  /** The photo for this arrival (the crate billboard uses it). */
  let photoTex = null;
  const names = Object.fromEntries((game.data?.characters?.characters ?? []).map((c) => [c.id, c.name]));
  const dressCtx = { assets: game.assets ?? null, colliders, photoTexture: () => photoTex, name: (id) => names[id] ?? '' };
  /** @type {THREE.Group[]} */
  let active = [];
  let plaque = null;
  return {
    name: 'present',
    scene,
    colliders,
    booth,
    groups,
    lighting,
    /** The plaque of the current ending ({ position, reach }) or null. */
    get plaque() {
      return plaque;
    },
    /**
     * Show the baseline plus one ending's dressing and plaque (null = plain baseline).
     * Dressing groups are built the first time they are needed.
     * @param {{ id: string, dressing?: string[], replacesBaseline?: boolean, plaque?: any } | null} ending
     * @param {{ photo?: string | null }} [opts] photo: data URL of this run's photograph
     */
    showEnding(ending, opts = {}) {
      const replace = !!ending?.replacesBaseline;
      groups.baseline_flats.visible = !replace;
      groups.baseline_towers.visible = !replace;
      // The flats' footprint stays solid either way (the port fills it with containers).
      if (photoTex) photoTex.dispose();
      photoTex = null;
      if (opts.photo && typeof document !== 'undefined') {
        photoTex = new THREE.TextureLoader().load(opts.photo);
        photoTex.colorSpace = THREE.SRGBColorSpace;
      }
      // Main ending's dressing plus small echoes of other endings that also came true (§14.1).
      const wanted = new Set([...(ending?.dressing ?? []), ...(opts.echoes ?? [])]);
      for (const name of wanted) {
        if (groups[name]) continue;
        if (BUILDERS[name]) {
          groups[name] = BUILDERS[name](dressCtx);
          scene.add(groups[name]);
        } else if (!warned.has(name)) {
          warned.add(name);
          console.warn(`[present] no builder for dressing "${name}"`);
        }
      }
      active = [];
      for (const [name, g] of Object.entries(groups)) {
        if (name.startsWith('baseline_')) continue;
        const on = wanted.has(name);
        g.visible = on;
        colliders.setEnabled(`dress:${name}`, on);
        if (on) {
          g.userData.onShow?.();
          active.push(g);
        }
      }
      if (plaque) scene.remove(plaque.group);
      colliders.removeTag('plaque');
      plaque = null;
      if (ending?.plaque) {
        const tiny = ending.id === 'nothing_changed';
        const [px, , pz] = ending.plaque.position;
        plaque = buildPlaque(ending.plaque, game.assets ?? null, { tiny, faceTowards: tiny ? [px + 5, pz] : undefined });
        scene.add(plaque.group);
        colliders.addCircle({ x: px, z: pz, r: 0.12, maxY: 1.5, tag: 'plaque' });
      }
    },
    water,
    sky,
    update(dt) {
      scrollTextures(scrolling, dt);
      water?.update(dt);
      booth.update(dt);
      walkers.update(dt, game.player?.position ?? null);
      life.update(dt);
      streetTrees.update(dt);
      sky?.update(dt);
      const pp = game.player?.position ?? null;
      for (const g of active) {
        g.userData.update?.(dt);
        g.traverse((o) => o.userData.tick?.(dt, pp)); // animated dressing people
      }
      plaque?.update(dt);
    },
  };
}

function buildGroundAndRiver(b, colliders) {
  const Q = L.QUAY;
  b.box('paving', -30, 30, -1, 0, Q.z, 45);
  b.box('deck', -30, 30, 0, 0.04, Q.z, Q.z + 2.6); // riverside walkway
  b.box('stone', -30, 30, -2.8, 0.1, Q.z - 0.6, Q.z + 0.15);
  b.box('water', -120, 120, -4, Q.waterY - 0.08, -160, Q.z - 0.6);
  colliders.addBox({ minX: -30, maxX: 30, minZ: Q.z - 3, maxZ: Q.z + 0.2, maxY: 3, invisible: true, tag: 'quay' });
  // Glass and steel railing along the river.
  const rz = Q.z + 0.12;
  for (let x = -20; x <= 20; x += 2) {
    b.boxAt('steel', x, 0.55, rz, 0.07, 1.1, 0.07);
    if (x < 20) b.boxAt('railGlass', x + 1, 0.55, rz, 1.9, 0.9, 0.03);
  }
  b.boxAt('steel', 0, 1.12, rz, 40.1, 0.06, 0.1);
  for (const x of HERITAGE_BOLLARDS) {
    b.cylinder('slate', x, 0.38, Q.bollardZ, 0.15, 0.18, 0.75, 8);
    b.cylinder('slate', x, 0.78, Q.bollardZ, 0.21, 0.21, 0.08, 8);
    colliders.addCircle({ x, z: Q.bollardZ, r: 0.2, maxY: 0.8, tag: 'bollard' });
  }
  // A water taxi moored where the barge was.
  const B = L.BARGE;
  const y = Q.waterY;
  b.box('white', B.minX + 2, B.maxX - 3, y - 0.5, y + 0.9, B.minZ + 0.6, B.maxZ - 0.4);
  b.box('navy', B.minX + 2, B.maxX - 3, y + 0.55, y + 0.75, B.maxZ - 0.42, B.maxZ - 0.38);
  b.box('glass', B.minX + 4, B.maxX - 5, y + 0.9, y + 2.0, B.minZ + 1.0, B.maxZ - 0.8);
  b.box('white', B.minX + 3.8, B.maxX - 4.8, y + 2.0, y + 2.15, B.minZ + 0.9, B.maxZ - 0.7);
}

/** Marlowe & Sons warehouse → "Marlowe Wharf" luxury flats. Own group (hidden by the working-port ending). */
function buildFlats(mats, colliders) {
  const W = L.WAREHOUSE;
  const h = W.h + 3;
  const b = new StaticBuilder(mats);
  b.box('brickClean', W.minX, W.maxX, 0, h, W.minZ, W.maxZ);
  b.box('slate', W.minX - 0.2, W.maxX + 0.2, h, h + 0.3, W.minZ - 0.2, W.maxZ + 0.2);
  const big = { lit: 'glass', dark: 'glass', width: 1.8, height: 2.0, floorH: 3, firstY: 4.2, spacing: 2.4 };
  windowGrid(b, 'e', W, h, () => true, big);
  windowGrid(b, 'n', W, h, () => true, big);
  windowGrid(b, 's', W, h, () => true, big);
  // Balconies on the river-facing (east) side.
  for (let y = 4; y < h - 2; y += 3) {
    for (let z = W.minZ + 2.4; z < W.maxZ - 1; z += 4.8) {
      b.box('slate', W.maxX, W.maxX + 0.9, y, y + 0.12, z - 1.2, z + 1.2);
      b.box('railGlass', W.maxX + 0.86, W.maxX + 0.9, y + 0.12, y + 1.0, z - 1.2, z + 1.2);
    }
  }
  // Glass lobby where the loading doors were, with the building's sign above.
  const D = W.door;
  b.box('glass', W.maxX, W.maxX + 0.05, 0, 3.4, D.minZ - 0.5, D.maxZ + 0.5);
  b.box('slate', W.maxX, W.maxX + 0.12, 3.5, 4.0, D.minZ - 1, D.maxZ + 1);
  b.box('steel', W.maxX + 0.12, W.maxX + 0.14, 3.6, 3.9, D.minZ - 0.6, D.maxZ + 0.6);
  colliders.addBox({ minX: W.minX, maxX: W.maxX, minZ: W.minZ, maxZ: W.maxZ, maxY: h, blocksCamera: true, tag: 'flats' });
  return b.build('baseline_flats', { noShadow: ['railGlass'] });
}

/** The Drowned Anchor → bright gastropub "The Anchor". */
function buildPub(b, colliders) {
  const P = L.PUB;
  b.box('brickPub', P.minX, P.maxX, 0, P.h, P.minZ, P.maxZ);
  b.box('slate', P.minX - 0.25, P.maxX + 0.25, P.h, P.h + 0.35, P.minZ - 0.25, P.maxZ + 0.25);
  colliders.addBox({ minX: P.minX, maxX: P.maxX, minZ: P.minZ, maxZ: P.maxZ, maxY: P.h, blocksCamera: true, tag: 'pub' });
  // Navy fascia and big ground-floor windows on the plaza sides.
  b.box('navy', P.minX - 0.08, P.minX, 2.9, 3.7, P.minZ, P.maxZ);
  b.box('navy', P.minX, P.maxX, 2.9, 3.7, P.minZ - 0.08, P.minZ);
  b.box('gold', P.minX - 0.1, P.minX - 0.08, 3.1, 3.5, P.door[1] - 1.6, P.door[1] + 1.6); // sign plate (art later)
  for (let z = P.minZ + 1.2; z < P.maxZ - 0.8; z += 2.6) {
    if (Math.abs(z - P.door[1]) < 1.3) continue;
    b.box('glass', P.minX - 0.05, P.minX, 0.5, 2.6, z - 0.9, z + 0.9);
  }
  b.box('navy', P.minX - 0.06, P.minX, 0, 2.5, P.door[1] - 0.65, P.door[1] + 0.65);
  windowGrid(b, 'w', P, P.h, () => true, { lit: 'glass', dark: 'glass', firstY: 4.6 });
  windowGrid(b, 'n', P, P.h, () => true, { lit: 'glass', dark: 'glass', firstY: 4.6 });
  windowGrid(b, 'n', P, 3.2, () => true, { lit: 'glass', dark: 'glass', firstY: 0.5, height: 2.0, width: 1.8 });
}

/** Terraces → small shops and offices, with shopfronts and awnings on plaza-facing sides. */
function buildShopBlock(b, colliders, bl) {
  const mat = FACADES[bl.id] ?? 'render';
  const h = bl.id === 'east_shed' ? 14 : bl.h;
  b.box(mat, bl.minX, bl.maxX, 0, h, bl.minZ, bl.maxZ);
  b.box('slate', bl.minX - 0.2, bl.maxX + 0.2, h, h + 0.3, bl.minZ - 0.2, bl.maxZ + 0.2);
  colliders.addBox({ minX: bl.minX, maxX: bl.maxX, minZ: bl.minZ, maxZ: bl.maxZ, maxY: h, blocksCamera: true, tag: bl.id });
  if (mat === 'towerGlass') return; // the curtain wall has its own mullions and floor lines
  bl.windows.forEach((face, i) => {
    windowGrid(b, face, bl, h, () => true, { lit: 'glass', dark: 'glass', firstY: 4.4 });
    windowGrid(b, face, bl, 3.4, () => true, { lit: 'glass', dark: 'glass', firstY: 0.4, width: 2.0, height: 2.2, spacing: 3.2 });
    // Awning strip over the shopfronts.
    const aw = AWNINGS[(i + bl.id.length) % 2];
    if (face === 'n') b.boxAt(aw, (bl.minX + bl.maxX) / 2, 2.95, bl.minZ - 0.45, bl.maxX - bl.minX - 0.6, 0.08, 0.9, 0, -0.25);
    if (face === 's') b.boxAt(aw, (bl.minX + bl.maxX) / 2, 2.95, bl.maxZ + 0.45, bl.maxX - bl.minX - 0.6, 0.08, 0.9, 0, 0.25);
    if (face === 'e') b.boxAt(aw, bl.maxX + 0.45, 2.95, (bl.minZ + bl.maxZ) / 2, 0.9, 0.08, bl.maxZ - bl.minZ - 0.6, 0, 0, 0.25);
    if (face === 'w') b.boxAt(aw, bl.minX - 0.45, 2.95, (bl.minZ + bl.maxZ) / 2, 0.9, 0.08, bl.maxZ - bl.minZ - 0.6, 0, 0, -0.25);
  });
}

function buildStreetFurniture(b, colliders) {
  // Modern street lamps where the gas lamps stood.
  for (const [x, z] of L.GAS_LAMPS) {
    b.cylinder('steel', x, 2.2, z, 0.05, 0.08, 4.4, 8);
    b.boxAt('steel', x, 4.45, z, 0.5, 0.08, 0.22);
    colliders.addCircle({ x, z, r: 0.15, maxY: 4.4, tag: 'lamp' });
  }
  for (const [x, z] of PLANTERS) colliders.addBox({ minX: x - 0.8, maxX: x + 0.8, minZ: z - 0.8, maxZ: z + 0.8, maxY: 0.6, tag: 'planter' });
  const trees = buildTrees(b, PLANTERS);
  for (const [x, z, rot] of BENCHES) {
    if (b.model(fittedGeometry('bench', 1.8, 0.9, 0.6), x, 0, z, rot)) {
      colliders.addBox({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.3, maxZ: z + 0.3, maxY: 0.9, tag: 'bench' });
      continue;
    }
    b.withTransform(x, 0, z, rot, () => {
      b.boxAt('timber', 0, 0.45, 0, 1.8, 0.08, 0.5);
      b.boxAt('timber', 0, 0.8, -0.22, 1.8, 0.4, 0.06);
      for (const s of [-0.75, 0.75]) b.boxAt('steel', s, 0.22, 0, 0.06, 0.44, 0.45);
    });
    colliders.addBox({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.3, maxZ: z + 0.3, maxY: 0.9, tag: 'bench' });
  }
  for (const [x, z] of CAFE_TABLES) {
    if (b.model(fittedGeometry('cafe_table', 0.9, 0.75, 0.9, { Wood: 0xf2f0ea }), x, 0, z)) {
      for (const s of [-1, 1]) b.model(fittedGeometry('cafe_chair', 0.45, 0.9, 0.45, { Wood: 0x2e3634 }), x + s * 0.75, 0, z, -s * Math.PI / 2);
      b.cylinder('steel', x, 1.6, z, 0.03, 0.03, 1.9, 6);
      b.add('umbrella', new THREE.ConeGeometry(1.3, 0.5, 8), x, 2.55, z);
      colliders.addCircle({ x, z, r: 0.9, maxY: 1, tag: 'cafe_table' });
      continue;
    }
    b.cylinder('white', x, 0.72, z, 0.45, 0.45, 0.04, 14);
    b.cylinder('steel', x, 1.3, z, 0.03, 0.03, 2.6, 6);
    b.add('umbrella', new THREE.ConeGeometry(1.3, 0.5, 8), x, 2.55, z);
    for (const s of [-1, 1]) b.boxAt('navy', x + s * 0.7, 0.45, z, 0.4, 0.06, 0.4);
    colliders.addCircle({ x, z, r: 0.9, maxY: 1, tag: 'cafe_table' });
  }
  // Coffee kiosk.
  const K = KIOSK;
  b.boxAt('awningTeal', K.x, 1.2, K.z, K.w, 2.4, K.d);
  b.boxAt('white', K.x, 2.5, K.z - 0.2, K.w + 0.4, 0.15, K.d + 0.6);
  b.boxAt('glass', K.x, 1.4, K.z - K.d / 2 - 0.02, K.w - 0.4, 0.9, 0.04);
  colliders.addBox({ minX: K.x - K.w / 2, maxX: K.x + K.w / 2, minZ: K.z - K.d / 2, maxZ: K.z + K.d / 2, maxY: 2.5, tag: 'kiosk' });
  // Pedestrian street: planters instead of the 1926 barricade.
  const R = L.BARRICADE;
  for (const x of [-3, 0, 3]) {
    b.boxAt('planter', x, 0.35, R.z, 1.8, 0.7, 1.0);
    b.add('leaf', new THREE.IcosahedronGeometry(0.6, 0), x, 0.95, R.z);
  }
  colliders.addBox({ minX: R.minX, maxX: R.maxX, minZ: R.z - 0.8, maxZ: R.z + 0.8, maxY: 1.2, tag: 'barricade' });
  // West edge: a low hedge instead of the brick wall; invisible safety edges as in the past.
  const w = L.WEST_WALL;
  b.box('leaf', w.minX, w.maxX, 0, 1.2, w.minZ, w.maxZ);
  colliders.addBox({ minX: w.minX, maxX: w.maxX, minZ: w.minZ, maxZ: w.maxZ, maxY: 1.2, tag: 'west_wall' });
  const M = L.MAP;
  colliders.addBox({ minX: M.minX - 3, maxX: M.minX - 0.6, minZ: -30, maxZ: 45, invisible: true, tag: 'edge' });
  colliders.addBox({ minX: M.maxX + 0.6, maxX: M.maxX + 3, minZ: -30, maxZ: 45, invisible: true, tag: 'edge' });
  colliders.addBox({ minX: -30, maxX: 30, minZ: M.maxZ + 1.2, maxZ: M.maxZ + 4, invisible: true, tag: 'edge' });
  return trees;
}

/** Docklands-style glass towers on the skyline. */
function buildTowers(mats) {
  const b = new StaticBuilder(mats);
  const towers = [
    [-42, -72, 14, 70], [-16, -88, 18, 112], [14, -76, 16, 86], [44, -66, 12, 60],
    [72, -22, 15, 78], [-72, -38, 14, 56], [62, 34, 14, 48], [30, -110, 20, 95],
  ];
  for (const [x, z, w, h] of towers) {
    b.boxAt('towerGlass', x, h / 2, z, w, h, w);
    b.boxAt('slate', x, h + 0.4, z, w + 0.3, 0.8, w + 0.3); // parapet
    b.boxAt('slate', x, h + 2.2, z, w * 0.5, 2.8, w * 0.5); // plant room
  }
  const g = b.build('baseline_towers');
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

/** Ordinary mid-rise neighbours around the edges (always present). */
function buildMidRise(mats) {
  const b = new StaticBuilder(mats);
  const keys = ['facadeBrick', 'facadeConcrete', 'stock', 'facadeBrick', 'facadeConcrete', 'stockGrey'];
  let i = 0;
  const strip = (x0, z0, x1, z1, depth) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.floor(len / 9);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const h = 10 + hash(x, z, 1) * 16;
      const w = 7 + hash(z, x, 2) * 2;
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      const key = keys[i++ % keys.length];
      b.boxAt(key, x, h / 2, z, alongX ? w : depth, h, alongX ? depth : w);
      // Plain brick blocks get windows on the side facing the wharf, with
      // steel frames, and a coping on the parapet (the facade textures have their own).
      if (key === 'stock' || key === 'stockGrey') {
        const nx = alongX ? 0 : -Math.sign(x0);
        const nz = alongX ? -Math.sign(z0) : 0;
        const face = depth / 2 + 0.04;
        const cols = Math.floor((w - 1) / 1.9);
        for (let fy = 1.4; fy < h - 1.5; fy += 3.2) {
          for (let c = 0; c < cols; c++) {
            const a = (c + 0.5) / cols - 0.5;
            const along = a * (w - 1);
            const wx = alongX ? x + along : x + nx * face;
            const wz = alongX ? z + nz * face : z + along;
            b.boxAt('steel', wx, fy + 0.85, wz, alongX ? 1.3 : 0.06, 1.75, alongX ? 0.06 : 1.3);
            b.boxAt('glass', wx + nx * 0.02, fy + 0.85, wz + nz * 0.02, alongX ? 1.16 : 0.06, 1.6, alongX ? 0.06 : 1.16);
          }
        }
        b.boxAt('steel', x, h + 0.08, z, (alongX ? w : depth) + 0.15, 0.16, (alongX ? depth : w) + 0.15);
      }
    }
  };
  strip(-70, -48, 70, -48, 10);
  strip(-45, 60, 45, 60, 10);
  strip(-45, -30, -45, 50, 10);
  strip(45, -30, 45, 50, 10);
  const g = b.build('present-midrise');
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

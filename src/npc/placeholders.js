// Grey-box characters: coloured capsules (and box animals) with name labels,
// placed from data/characters.json. Replaced by real models in Phase 6.
//
// Every character is a root Group (position + facing, forward = +Z) holding:
//   userData.body     inner Group that animations move/tilt (never the root)
//   userData.collider its collision circle/box (kept in sync by npc.js)
//   userData.helmet   constables/sergeant: the helmet mesh (knocked off by the horse)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeLabel } from './label.js';
import { STAND_HEIGHTS } from '../world/layout.js';
import { riggedModel, posedGeometry } from '../core/models.js';
import { SKIN_TONES, HAIR_COLOURS } from './ambient.js';

/**
 * Real models per role (MANIFEST.md: recolour by material name). Used when the
 * file exists; otherwise the capsule placeholder stays.
 */
const ROLE_MODELS = {
  photographer: { model: 'human', colours: { Shirt: 0x5e5040, Pants: 0x2e2a26, Hair: 0x3a2a1a } },
  leader: { model: 'human', colours: { Shirt: 0x7a3a28, Pants: 0x34302c, Hair: 0x6a3a1a } },
  sergeant: { model: 'human', colours: { Shirt: 0x1a2440, Pants: 0x151c30, Hair: 0x2a2018 } },
  driver: { model: 'human', colours: { Shirt: 0x8a7a5a, Pants: 0x3e3428, Hair: 0x4a3420 } },
  owner: { model: 'human_suit', colours: { Shirt: 0x2a2a2e, Pants: 0x2a2a2e, Details: 0xe8e4d8, TieTexture: 0x6a1a1a, Hair: 0x9a9890 } },
  crane_op: { model: 'human', colours: { Shirt: 0x45503a, Pants: 0x2e3330, Hair: 0x2a2018 } },
  landlady: { model: 'human_female', colours: { Dress: 0x6a2a3a, Shoes: 0x2a1a14, Hair: 0x5a3020 } },
  gang: { model: 'human_suit', colours: { Shirt: 0x3a3442, Pants: 0x3a3442, Details: 0xd8d0c0, TieTexture: 0x1a1a1a, Hair: 0x1a1410 } },
  paperboy: { model: 'human', scale: 0.75, colours: { Shirt: 0xa88a50, Pants: 0x4a3a2a, Hair: 0x8a5a2a } },
  constable_patrol: { model: 'human', colours: { Shirt: 0x1d2a4a, Pants: 0x18203a, Hair: 0x2a2018 } },
  constable: { model: 'human', colours: { Shirt: 0x1d2a4a, Pants: 0x18203a, Hair: 0x3a2a1a } },
  dog: { model: 'dog', colours: { Main: 0x7a5230, Main_Light: 0xc9a77a } },
  horse: { model: 'horse', colours: {} },
};

/**
 * Swap a placeholder's body meshes for the rigged model, if it loaded.
 * Keeps helmet/cap meshes (they sit on top of the head).
 */
function useModel(root, role) {
  const spec = ROLE_MODELS[role];
  const rig = spec && riggedModel(spec.model, spec.colours);
  if (!rig) return;
  const body = root.userData.body;
  for (const child of [...body.children]) {
    if (child !== root.userData.helmet && child !== root.userData.cap) child.removeFromParent();
  }
  // The model's head is smaller than the capsule: shrink and lower helmet/cap to sit on it.
  if (root.userData.helmet) {
    root.userData.helmet.scale.set(0.62, 0.66, 0.62);
    root.userData.helmet.position.y = 1.72;
  }
  if (root.userData.cap) {
    root.userData.cap.scale.set(0.68, 1, 0.68);
    root.userData.cap.position.set(0, 1.71, 0.02);
  }
  if (spec.scale) {
    rig.object.scale.multiplyScalar(spec.scale);
    for (const k of ['helmet', 'cap']) if (root.userData[k]) root.userData[k].position.y *= spec.scale;
  }
  rig.object.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  body.add(rig.object);
  root.userData.rig = rig;
  // Hats follow the head (walk bob, glances) instead of floating at a fixed height.
  for (const k of ['helmet', 'cap']) if (root.userData[k]) attachToHead(root, rig, root.userData[k]);
}

/** Re-parent a hat onto the rig's Head bone, keeping where it sits now (root at the origin, idle pose). */
export function attachToHead(root, rig, hat) {
  const head = rig.object.getObjectByName('Head');
  if (!head) return;
  const idle = rig.clips.find((c) => c.name === 'idle');
  if (idle) {
    rig.mixer.clipAction(idle).play();
    rig.mixer.update(0);
  }
  root.updateMatrixWorld(true);
  head.attach(hat);
  // Placed for the original (bigger) head: pull it in towards the smaller one.
  const k = rig.object.userData.headShrink ?? 1;
  hat.position.multiplyScalar(k);
  hat.scale.multiplyScalar(k);
  rig.mixer.stopAllAction();
}

/** Placeholder colours per role (grey-box readability only). */
const COLOURS = {
  photographer: 0x8a7a5a,
  leader: 0x9a5a3a,
  sergeant: 0x1d2a4a,
  driver: 0xb8a070,
  owner: 0x2a2a2a,
  crane_op: 0x4a5a3a,
  landlady: 0xa06070,
  gang: 0x3a3048,
  paperboy: 0xc09040,
  constable_patrol: 0x24345a,
  constable: 0x1f2d4d,
};

export const HUMAN_RADIUS = 0.3;
export const HUMAN_HEIGHT = 1.75;

const capsuleGeo = new THREE.CapsuleGeometry(HUMAN_RADIUS, HUMAN_HEIGHT - HUMAN_RADIUS * 2, 4, 10);
capsuleGeo.translate(0, HUMAN_HEIGHT / 2, 0);
const noseGeo = new THREE.BoxGeometry(0.12, 0.08, 0.14);
const helmetGeo = custodianHelmetGeometry();
const capGeo = flatCapGeometry();
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
const noseMat = mat(0xd8c0a0);
const helmetMat = new THREE.MeshStandardMaterial({ color: 0x141a2a, roughness: 0.55 });
const badgeGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.01, 8).rotateX(Math.PI / 2);
const badgeMat = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, roughness: 0.35, metalness: 0.8 });

/** @param {number} colour @param {{ helmet?: boolean, cap?: number }} [opts] */
function human(colour, opts = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const capsule = new THREE.Mesh(capsuleGeo, mat(colour));
  capsule.castShadow = true;
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, HUMAN_HEIGHT - 0.25, HUMAN_RADIUS);
  body.add(capsule, nose);
  if (opts.helmet) {
    const h = new THREE.Mesh(helmetGeo, helmetMat);
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.position.set(0, -0.045, 0.226);
    badge.rotation.x = -0.12;
    badge.scale.set(1, 1.2, 1);
    h.add(badge);
    h.position.y = HUMAN_HEIGHT + 0.08;
    h.castShadow = true;
    body.add(h);
    root.userData.helmet = h;
  }
  if (opts.cap !== undefined) {
    const c = new THREE.Mesh(capGeo, mat(opts.cap));
    c.position.set(0, HUMAN_HEIGHT - 0.02, 0.04);
    c.castShadow = true;
    body.add(c);
    root.userData.cap = c;
  }
  root.add(body);
  root.userData.body = body;
  return root;
}

/** Box animal: body + head (forward = +Z). */
function animal(colour, size, head, legH = 0.35) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const m = mat(colour);
  const b = new THREE.Mesh(new THREE.BoxGeometry(...size), m);
  b.position.y = legH + size[1] / 2;
  const h = new THREE.Mesh(new THREE.BoxGeometry(...head), m);
  h.position.set(0, legH + size[1] * 0.95, size[2] / 2 + head[2] * 0.35);
  b.castShadow = h.castShadow = true;
  body.add(b, h);
  root.add(body);
  root.userData.body = body;
  return root;
}

/**
 * @param {{ data: { characters: any }, colliders: import('../world/colliders.js').Colliders }} game
 */
export function buildCharacterPlaceholders(game) {
  const { characters, police_line: police, crowd } = game.data.characters;
  const root = new THREE.Group();
  root.name = 'npc-placeholders';
  /** @type {Record<string, THREE.Object3D>} */
  const byId = {};

  for (const c of characters) {
    if (c.id === 'traveller') continue;
    let obj;
    let labelY = HUMAN_HEIGHT + 0.55;
    if (c.id === 'dog') {
      obj = animal(0x7a5a3a, [0.35, 0.3, 0.7], [0.22, 0.22, 0.26], 0.2);
      labelY = 0.9;
    } else if (c.id === 'horse') {
      obj = animal(0x5a3a22, [0.8, 1.2, 2.3], [0.4, 0.5, 0.8], 1.0);
      labelY = 2.7;
    } else {
      const helmet = c.id === 'sergeant' || c.id === 'constable_patrol';
      const cap = c.id === 'gang' || c.id === 'leader' || c.id === 'paperboy' ? 0x2a2620 : undefined;
      obj = human(COLOURS[c.id] ?? 0x777777, { helmet, cap });
    }
    useModel(obj, c.id);
    const [x, y, z] = c.spawn;
    obj.position.set(x, y + (STAND_HEIGHTS[c.id] ?? 0), z);
    face(obj, c.facing);
    const label = makeLabel(c.name, { sub: c.title || undefined });
    label.position.set(0, labelY, 0);
    obj.add(label);
    obj.name = c.id;
    root.add(obj);
    byId[c.id] = obj;
    if (c.id === 'horse') {
      obj.userData.collider = game.colliders.addBox({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 1.25, maxZ: z + 1.25, maxY: 2.2, tag: 'npc:horse' });
    } else if (c.id !== 'dog' && y < 1) {
      obj.userData.collider = game.colliders.addCircle({ x, z, r: 0.35, maxY: 2, tag: `npc:${c.id}` });
    }
  }

  police.positions.forEach(([x0, y, z0], i) => {
    const obj = human(COLOURS.constable, { helmet: true });
    useModel(obj, 'constable');
    // A real cordon is never ruler-straight: each man a little forward or back,
    // turned a touch, a slightly different height (deterministic per slot).
    const j = (k) => Math.sin((i + 1) * 12.9898 + k * 78.233) * 0.5;
    const x = x0 + j(1) * 0.25;
    const z = z0 + j(2) * 0.4;
    obj.position.set(x, y, z);
    face(obj, police.facing);
    obj.rotation.y += j(3) * 0.22;
    obj.scale.multiplyScalar(1 + j(4) * 0.07);
    obj.name = `constable_${i}`;
    root.add(obj);
    byId[obj.name] = obj;
    obj.userData.collider = game.colliders.addCircle({ x, z, r: 0.35, maxY: 2, tag: 'npc:constable' });
  });

  const crowdBuilt = buildCrowd(crowd, game.colliders);
  root.add(crowdBuilt.mesh);
  for (const m of crowdBuilt.members) if (m.object) root.add(m.object);
  return { root, byId, crowd: crowdBuilt };
}

/**
 * Crowd of strikers as one InstancedMesh, deterministic positions in the area.
 * Returns the per-member data so crowd.js can animate them.
 */
/** 1926 dockers' clothes: work shirts, waistcoats, trousers in browns, greys and navy. */
const DOCKER_OUTFITS = [
  { Shirt: 0x8a8070, Pants: 0x3a352e, Hair: 0x2a1e14 },
  { Shirt: 0x5a6270, Pants: 0x2e2c2a, Hair: 0x3a2a1a },
  { Shirt: 0xa89a80, Pants: 0x44403a, Hair: 0x1a1410 },
  { Shirt: 0x6e5a44, Pants: 0x2a2a30, Hair: 0x5a3a22 },
  { Shirt: 0x4a5244, Pants: 0x3a3428, Hair: 0x2a2018 },
  { Shirt: 0x9aa0a8, Pants: 0x34302a, Hair: 0x6a6258 },
  { Shirt: 0x7a3a2a, Pants: 0x2e2a26, Hair: 0x2a1e14 },
  { Shirt: 0xb8ae98, Pants: 0x4a4238, Hair: 0x3a2a1a },
];
const CAP_COLOURS = [0x2a2620, 0x3a342c, 0x22252a, 0x4a4036];

/**
 * One animated docker (rigged model): outfit, build and cap vary per member.
 * @returns {THREE.Object3D | null}
 */
function docker(i, rnd) {
  // Limehouse in 1926: dockers from everywhere — vary skin and hair too.
  const skin = SKIN_TONES[Math.floor(Math.pow(rnd(), 1.5) * SKIN_TONES.length)];
  const hair = HAIR_COLOURS[Math.floor(rnd() * 7)];
  const rig = riggedModel('human', { ...DOCKER_OUTFITS[i % DOCKER_OUTFITS.length], Skin: skin, Hair: hair });
  if (!rig) return null;
  const root = new THREE.Group();
  root.name = `docker_${i}`;
  // Builds: a little taller/shorter and broader/slimmer.
  const h = 0.94 + rnd() * 0.12;
  const w = 0.94 + rnd() * 0.14;
  rig.object.scale.multiply(new THREE.Vector3(w, h, w));
  rig.object.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  root.add(rig.object);
  if (rnd() < 0.85) {
    const cap = new THREE.Mesh(capGeo, mat(CAP_COLOURS[i % CAP_COLOURS.length]));
    cap.scale.set(0.68, 1, 0.68);
    cap.position.set(0, 1.71 * h, 0.02);
    cap.castShadow = true;
    root.add(cap);
    attachToHead(root, rig, cap);
  }
  root.userData.rig = rig;
  return root;
}

function buildCrowd(crowd, colliders) {
  const { count, area, facing } = crowd;
  let seedA = 11;
  const rndA = () => {
    seedA = (seedA * 16807) % 2147483647;
    return seedA / 2147483647;
  };
  const dockers = [];
  for (let i = 0; i < count; i++) dockers.push(docker(i, rndA));
  const animated = dockers.every(Boolean);
  const posed = animated ? null : crowdGeometry();
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, vertexColors: !!posed });
  // Fallback (models missing): one instanced mesh of posed dockers / capsules.
  const mesh = new THREE.InstancedMesh(posed ?? capsuleGeo, material, animated ? 0 : count);
  mesh.name = 'crowd';
  mesh.castShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const yaw = Math.atan2(facing[0], facing[2]);
  // With the real model the colours tint its (light) clothes; with capsules they are the colour.
  const colours = posed
    ? [0xd8ccb8, 0xb8b4ac, 0xc8b8a0, 0xa8acb4, 0xbca890, 0x9ca0a8]
    : [0x6a6258, 0x55524c, 0x4a4540, 0x6e5e4a, 0x3f4650, 0x5c5246];
  const members = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 40; tries++) {
      x = area.xMin + 0.4 + rnd() * (area.xMax - area.xMin - 0.8);
      z = area.zMin + 0.4 + rnd() * (area.zMax - area.zMin - 0.8);
      if (members.every((m) => (m.home.x - x) ** 2 + (m.home.z - z) ** 2 > 1.3 ** 2)) break;
    }
    const scale = 0.92 + rnd() * 0.14;
    if (!animated) mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    const collider = colliders.addCircle({ x, z, r: 0.33, maxY: 2, tag: 'npc:crowd' });
    members.push({ home: { x, z }, yaw, scale, phase: rnd() * Math.PI * 2, collider, object: animated ? dockers[i] : null });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { mesh, members };
}

/**
 * A 1920s flat cap: a soft, low crown that slopes to the front and a short
 * stiff peak, instead of a flat disc. Built at the placeholder size (scaled
 * 0.68 in x/z onto the model's head); centred like the old cylinder.
 */
/**
 * A Metropolitan custodian helmet (same footprint as the old cone, centred,
 * y -0.16…0.23): a narrow rim, near-straight sides, a high rounded dome and a
 * small rose boss on top. The brass star plate is a child mesh.
 */
function custodianHelmetGeometry() {
  const profile = [
    [0.2, -0.155], [0.248, -0.16], [0.248, -0.148], [0.226, -0.14], [0.222, -0.06], [0.214, 0], [0.2, 0.06],
    [0.18, 0.11], [0.15, 0.15], [0.11, 0.178], [0.06, 0.192], [0.035, 0.195], [0.036, 0.215], [0.026, 0.228], [0.001, 0.232],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profile, 22);
  geo.scale(1, 1, 1.08); // a little longer front to back, like the real thing
  geo.deleteAttribute('uv');
  return geo;
}

function flatCapGeometry() {
  const crown = new THREE.SphereGeometry(0.21, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  crown.scale(1, 0.42, 1.05);
  crown.rotateX(0.12); // lower at the front
  crown.translate(0, -0.035, -0.01);
  const band = new THREE.CylinderGeometry(0.205, 0.205, 0.03, 14, 1, true);
  band.translate(0, -0.03, -0.01);
  const peak = new THREE.CylinderGeometry(0.2, 0.2, 0.014, 14, 1, false, -Math.PI / 2, Math.PI);
  peak.scale(0.95, 1, 0.75);
  peak.rotateX(0.22);
  peak.translate(0, -0.035, 0.07);
  for (const g of [crown, band, peak]) g.deleteAttribute('uv');
  return mergeGeometries([crown, band, peak], false);
}

/** A docker in a flat cap, frozen in the idle pose (one geometry for the instanced crowd). */
function crowdGeometry() {
  const geo = posedGeometry('human', { Shirt: 0x9a948a, Pants: 0x55504a, Hair: 0x3a2a1a }, 'idle', 0.3);
  if (!geo) return null;
  geo.computeBoundingBox();
  const cap = flatCapGeometry().scale(0.68 * 0.92, 0.92, 0.68 * 0.92);
  cap.translate(0, geo.boundingBox.max.y - 0.045, 0.02);
  cap.deleteAttribute('uv');
  const c = new THREE.Color(0x2a2620);
  const col = new Float32Array(cap.attributes.position.count * 3);
  for (let i = 0; i < cap.attributes.position.count; i++) c.toArray(col, i * 3);
  cap.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return mergeGeometries([geo, cap], false) ?? geo;
}

/** Turn an object (forward = +Z) to face a direction vector [x, y, z]. */
export function face(obj, dir) {
  obj.rotation.y = Math.atan2(dir[0], dir[2]);
}

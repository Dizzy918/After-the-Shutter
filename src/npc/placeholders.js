// Grey-box characters: coloured capsules (and box animals) with name labels,
// placed from data/characters.json. Replaced by real models in Phase 6.
//
// Every character is a root Group (position + facing, forward = +Z) holding:
//   userData.body     inner Group that animations move/tilt (never the root)
//   userData.collider its collision circle/box (kept in sync by npc.js)
//   userData.helmet   constables/sergeant: the helmet mesh (knocked off by the horse)
import * as THREE from 'three';
import { makeLabel } from './label.js';
import { STAND_HEIGHTS } from '../world/layout.js';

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
const helmetGeo = new THREE.CylinderGeometry(0.12, 0.24, 0.32, 10);
const capGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.08, 10);
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
const noseMat = mat(0xd8c0a0);
const helmetMat = mat(0x141c30);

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

  police.positions.forEach(([x, y, z], i) => {
    const obj = human(COLOURS.constable, { helmet: true });
    obj.position.set(x, y, z);
    face(obj, police.facing);
    obj.name = `constable_${i}`;
    root.add(obj);
    byId[obj.name] = obj;
    obj.userData.collider = game.colliders.addCircle({ x, z, r: 0.35, maxY: 2, tag: 'npc:constable' });
  });

  const crowdBuilt = buildCrowd(crowd, game.colliders);
  root.add(crowdBuilt.mesh);
  return { root, byId, crowd: crowdBuilt };
}

/**
 * Crowd of strikers as one InstancedMesh, deterministic positions in the area.
 * Returns the per-member data so crowd.js can animate them.
 */
function buildCrowd(crowd, colliders) {
  const { count, area, facing } = crowd;
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(capsuleGeo, material, count);
  mesh.name = 'crowd';
  mesh.castShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const yaw = Math.atan2(facing[0], facing[2]);
  const colours = [0x6a6258, 0x55524c, 0x4a4540, 0x6e5e4a, 0x3f4650, 0x5c5246];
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
    mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    const collider = colliders.addCircle({ x, z, r: 0.33, maxY: 2, tag: 'npc:crowd' });
    members.push({ home: { x, z }, yaw, scale, phase: rnd() * Math.PI * 2, collider });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { mesh, members };
}

/** Turn an object (forward = +Z) to face a direction vector [x, y, z]. */
export function face(obj, dir) {
  obj.rotation.y = Math.atan2(dir[0], dir[2]);
}

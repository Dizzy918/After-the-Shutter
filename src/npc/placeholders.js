// Grey-box characters: coloured capsules (and box animals) with name labels,
// placed from data/characters.json. Replaced by real NPCs in Phases 4 and 6.
import * as THREE from 'three';
import { makeLabel } from './label.js';
import { STAND_HEIGHTS } from '../world/layout.js';

/** Placeholder colours per role (not content, just grey-box readability). */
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
  crowd: 0x6a6258,
};

const HUMAN_RADIUS = 0.3;
const HUMAN_HEIGHT = 1.75;

/**
 * @param {{ data: { characters: any }, colliders: import('../world/colliders.js').Colliders }} game
 */
export function buildCharacterPlaceholders(game) {
  const { characters, police_line: police, crowd } = game.data.characters;
  const root = new THREE.Group();
  root.name = 'npc-placeholders';
  /** @type {Record<string, THREE.Object3D>} */
  const byId = {};

  const capsuleGeo = new THREE.CapsuleGeometry(HUMAN_RADIUS, HUMAN_HEIGHT - HUMAN_RADIUS * 2, 4, 10);
  capsuleGeo.translate(0, HUMAN_HEIGHT / 2, 0);
  const noseGeo = new THREE.BoxGeometry(0.12, 0.08, 0.14);
  const helmetGeo = new THREE.CylinderGeometry(0.12, 0.24, 0.32, 10);
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const noseMat = mat(0xd8c0a0);

  const human = (colour, helmet = false) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(capsuleGeo, mat(colour));
    body.castShadow = true;
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, HUMAN_HEIGHT - 0.25, HUMAN_RADIUS);
    g.add(body, nose);
    if (helmet) {
      const h = new THREE.Mesh(helmetGeo, mat(0x141c30));
      h.position.y = HUMAN_HEIGHT + 0.08;
      h.castShadow = true;
      g.add(h);
    }
    return g;
  };

  for (const c of characters) {
    if (c.id === 'traveller') continue;
    let obj;
    let labelY = HUMAN_HEIGHT + 0.55;
    let collider = { r: 0.35 };
    if (c.id === 'dog') {
      obj = animal(0x7a5a3a, [0.35, 0.3, 0.7], [0.22, 0.22, 0.26]);
      labelY = 0.9;
      collider = null; // sleeps on the sacks, which already block
    } else if (c.id === 'horse') {
      obj = animal(0x5a3a22, [0.8, 1.2, 2.3], [0.4, 0.5, 0.8], 1.0);
      labelY = 2.6;
      collider = null; // box collider below (she is long, not round)
    } else {
      obj = human(COLOURS[c.id] ?? 0x777777, c.id === 'sergeant' || c.id === 'constable_patrol');
    }
    const [x, y, z] = c.spawn;
    obj.position.set(x, y + (STAND_HEIGHTS[c.id] ?? 0), z);
    face(obj, c.facing);
    const label = makeLabel(c.name, { sub: c.title || undefined });
    label.position.set(x, obj.position.y + labelY, z);
    root.add(obj, label);
    obj.name = c.id;
    byId[c.id] = obj;
    if (collider && y < 1) game.colliders.addCircle({ x, z, r: collider.r, maxY: 2, tag: `npc:${c.id}` });
    if (c.id === 'horse') {
      game.colliders.addBox({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 1.25, maxZ: z + 1.25, maxY: 2.2, tag: 'npc:horse' });
    }
  }

  police.positions.forEach(([x, y, z], i) => {
    const obj = human(COLOURS.constable, true);
    obj.position.set(x, y, z);
    face(obj, police.facing);
    obj.name = `constable_${i}`;
    root.add(obj);
    byId[obj.name] = obj;
    game.colliders.addCircle({ x, z, r: 0.35, maxY: 2, tag: 'npc:constable' });
  });

  root.add(buildCrowd(crowd, capsuleGeo, game.colliders));
  return { root, byId };
}

/** Box animal: body + head (forward = +Z). */
function animal(colour, body, head, legH = 0.35) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(...body), m);
  b.position.y = legH + body[1] / 2;
  const h = new THREE.Mesh(new THREE.BoxGeometry(...head), m);
  h.position.set(0, legH + body[1] * 0.95, body[2] / 2 + head[2] * 0.35);
  b.castShadow = h.castShadow = true;
  g.add(b, h);
  return g;
}

/** Crowd of strikers as one InstancedMesh, deterministic positions in the area. */
function buildCrowd(crowd, capsuleGeo, colliders) {
  const { count, area, facing } = crowd;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(capsuleGeo, mat, count);
  mesh.name = 'crowd';
  mesh.castShadow = true;
  const rot = Math.atan2(facing[0], facing[2]);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  const colours = [0x6a6258, 0x55524c, 0x4a4540, 0x6e5e4a, 0x3f4650, 0x5c5246];
  const placed = [];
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
      if (placed.every(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 > 1.3 ** 2)) break;
    }
    placed.push([x, z]);
    const s = 0.92 + rnd() * 0.14;
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, s, 1));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    colliders.addCircle({ x, z, r: 0.33, maxY: 2, tag: 'npc:crowd' });
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/** Turn an object (forward = +Z) to face a direction vector [x, y, z]. */
export function face(obj, dir) {
  obj.rotation.y = Math.atan2(dir[0], dir[2]);
}

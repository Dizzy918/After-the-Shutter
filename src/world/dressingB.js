// Present-day dressing for endings 7–12 (GAME_DESIGN §10.2). See dressingA.js.
import * as THREE from 'three';
import { t } from '../core/text.js';
import { kitMats, signTexture, signPlane, box, plinth, statuePerson, people, yawTo } from './dressingKit.js';
import * as L from './layout.js';
import { containerTextures } from './containerTex.js';

const TOURISTS = [0xe0533d, 0x3d8bd9, 0xf2c14e, 0x5bb36a, 0x9b6bd1, 0xf08a5d, 0x2a9d8f];
const OFFICE = [0x3a4a6a, 0x5a5a62, 0x2f3e52, 0x6a5a4a];
// Real fleet colours, sun-faded: rust red, navy, sea blue, green, ochre, grey, off-white, brown.
const darkGlass = new THREE.MeshStandardMaterial({ color: 0x1a222a, roughness: 0.15, metalness: 0.6 });
const steelRope = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.5, metalness: 0.7 });
const hullRed = new THREE.MeshStandardMaterial({ color: 0x6e2a22, roughness: 0.7 });
const funnelMat = new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.6 });

/** A round bar from a to b. */
function beam(mat, a, b, r) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true;
  return m;
}

const CONTAINERS = [0x8e3a2c, 0x26406a, 0x2f5d7c, 0x3d6648, 0xa8803a, 0x6c7378, 0xb9b5aa, 0x7a4630];

function solid(ctx, name, minX, maxX, minZ, maxZ, maxY = 2.5) {
  ctx.colliders.addBox({ minX, maxX, minZ, maxZ, maxY, blocksCamera: maxY > 2, tag: `dress:${name}` });
}
function group(name) {
  const g = new THREE.Group();
  g.name = name;
  return g;
}

/** The traveller's silhouette with brass goggles (mural/posters) until the art exists. */
function strangerTexture(ctx, imagePath, text, w, h, bg) {
  if (ctx.assets?.has(imagePath) || typeof document === 'undefined') return signTexture(ctx.assets, imagePath, text, { w, h });
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bg[0]);
  grad.addColorStop(1, bg[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const cx = w / 2;
  const s = Math.min(w, h) / 512;
  g.fillStyle = '#16161c';
  g.beginPath(); // long coat
  g.moveTo(cx - 70 * s, h * 0.42);
  g.lineTo(cx + 70 * s, h * 0.42);
  g.lineTo(cx + 120 * s, h * 0.95);
  g.lineTo(cx - 120 * s, h * 0.95);
  g.fill();
  g.beginPath();
  g.arc(cx, h * 0.34, 52 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d9a441'; // goggles on the forehead
  g.fillRect(cx - 50 * s, h * 0.27, 100 * s, 18 * s);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = `700 ${Math.floor(44 * s)}px Georgia, serif`;
  g.fillText(text, cx, h * 0.14);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const DRESSING_B = {
  /** 7: no flats, no towers: a busy working port (replaces the baseline). */
  working_port(ctx) {
    const g = group('working_port');
    const W = L.WAREHOUSE;
    const geo = new THREE.BoxGeometry(2.4, 2.6, 6);
    const skin = containerTextures();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.25, map: skin?.map ?? null, normalMap: skin?.normalMap ?? null });
    const stacks = new THREE.InstancedMesh(geo, mat, 48);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let cx = 0; cx < 3; cx++) {
      for (let cz = 0; cz < 3; cz++) {
        const height = 2 + ((cx * 3 + cz) % 3);
        for (let k = 0; k < height && n < 48; k++, n++) {
          m.makeTranslation(W.minX + 1.6 + cx * 3.1, 1.3 + k * 2.6, W.minZ + 3.4 + cz * 6.6);
          stacks.setMatrixAt(n, m);
          stacks.setColorAt(n, new THREE.Color(CONTAINERS[(n * 7) % CONTAINERS.length]));
        }
      }
    }
    stacks.count = n;
    stacks.castShadow = true;
    g.add(stacks);
    // Ship-to-shore crane straddling the walkway, boom out over the river.
    const yellow = new THREE.MeshStandardMaterial({ color: 0xc9971e, roughness: 0.62, metalness: 0.3 });
    for (const [x, z] of [[-1, -17.2], [9, -17.2], [-1, -13.6], [9, -13.6]]) {
      g.add(box(yellow, 0.7, 20, 0.7, x, 10, z));
      ctx.colliders.addCircle({ x, z, r: 0.45, maxY: 20, tag: 'dress:working_port' });
    }
    g.add(box(yellow, 11, 1.2, 4.5, 4, 20.6, -15.4), box(yellow, 2.4, 1.6, 34, 4, 22, -30));
    // Portal beams and cross-bracing between the legs, as on a real ship-to-shore crane.
    for (const z of [-17.2, -13.6]) {
      g.add(box(yellow, 10.7, 0.6, 0.5, 4, 8, z));
      for (const [ax, bx] of [[-1, 4], [9, 4]]) g.add(beam(yellow, [ax, 8.3, z], [bx, 19.9, z], 0.28));
    }
    for (const x of [-1, 9]) g.add(beam(yellow, [x, 1.2, -17.2], [x, 7.7, -13.6], 0.25), beam(yellow, [x, 1.2, -13.6], [x, 7.7, -17.2], 0.25));
    // Operator's cab under the trolley and the hoist ropes.
    g.add(box(kitMats.white, 1.6, 1.4, 1.8, 4, 19.3, -21), box(darkGlass, 1.64, 0.6, 1.2, 4, 19.4, -21.3));
    for (const dx of [-0.3, 0.3]) g.add(beam(steelRope, [4 + dx, 18.6, -22], [4 + dx, 9, -22], 0.025));
    // A cargo ship at the quay, stacked with containers.
    const hull = new THREE.MeshStandardMaterial({ color: 0x23364d, roughness: 0.6 });
    g.add(box(hull, 40, 6, 11, 4, -1, -30), box(kitMats.white, 6, 8, 9, 20, 6, -30));
    // The bridge: rows of dark windows, a wider wheelhouse deck on top, a funnel.
    for (let k = 0; k < 3; k++) g.add(box(darkGlass, 6.06, 0.7, 9.06, 20, 3.6 + k * 2.2, -30));
    g.add(box(kitMats.white, 7.5, 1.6, 10.6, 20, 10.8, -30), box(darkGlass, 7.56, 0.8, 10.66, 20, 10.9, -30));
    g.add(box(hullRed, 40.1, 1.6, 11.1, 4, -3.2, -30)); // red boot-topping at the waterline
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4, 16), funnelMat);
    funnel.position.set(21.5, 13.5, -30);
    funnel.castShadow = true;
    g.add(funnel);
    const deck = new THREE.InstancedMesh(geo, mat, 24);
    for (let i = 0; i < 24; i++) {
      m.makeTranslation(-12 + (i % 8) * 3.4, 3.3 + Math.floor(i / 16) * 2.6, -32 + (Math.floor(i / 8) % 2) * 6.5);
      deck.setMatrixAt(i, m);
      deck.setColorAt(i, new THREE.Color(CONTAINERS[(i * 5) % CONTAINERS.length]));
    }
    g.add(deck);
    g.add(people([[-9.5, -6, 1.2], [-9, 3, -1.4], [2, -15.5, 0.3], [6, -15.8, -0.8], [-6, -12, 2], [12, -14, -1.6]], [0x2a2a2a], { hiVis: true }));
    return g;
  },

  /** 8: every sign reads OPEN 24/7; tired office workers. */
  open_247_signs(ctx) {
    const g = group('open_247_signs');
    const tex = signTexture(ctx.assets, 'assets/images/sign_open_247.png', t('signs.open247'), { bg: '#c0281e', fg: '#ffffff', crop: [0.14, 0.18, 0.86, 0.6], cover: 4 });
    for (const [x, y, z, yaw] of [[7.5, 3.4, 17.9, Math.PI], [-8, 3.4, 19.9, Math.PI], [-17, 3.2, 14.06, 0], [10.9, 3.3, 8.5, -Math.PI / 2], [6.5, 2.75, 14.85, Math.PI], [-10.9, 3.6, -6.5, Math.PI / 2]]) {
      const s = signPlane(tex, 3.2, 0.8, 0.5);
      s.position.set(x, y, z);
      s.rotation.y = yaw;
      g.add(s);
    }
    // Exhausted office workers asleep on the benches.
    const slumped = people([[-6.55, -7.85, 0], [15.1, -7.85, 0], [-6.45, 12.05, Math.PI]], OFFICE, { clip: 'sit', talk: false });
    slumped.children.forEach((p) => { if (!p.children.some((c) => c.isSkinnedMesh || c.getObjectByName?.('Head'))) { p.rotation.x = 0.35; p.position.y = -0.35; } else p.children[0].rotation.x = 0.25; });
    g.add(slumped);
    return g;
  },

  /** 8: a calendar billboard with no Saturday or Sunday. */
  no_weekend_billboard(ctx) {
    const g = group('no_weekend_billboard');
    const s = signPlane(signTexture(ctx.assets, 'assets/images/billboard_no_weekend.png', [t('signs.noWeekendDays'), t('signs.noWeekendSlogan')], { bg: '#f4f1e8', fg: '#1d2b4a', border: '#1d2b4a' }), 9, 3.8, 0.35);
    s.position.set(19.85, 7, -9);
    s.rotation.y = -Math.PI / 2;
    g.add(box(kitMats.slate, 0.3, 4.2, 9.4, 20, 7, -9), s);
    return g;
  },

  /** 8: desks set up outdoors on the plaza. */
  outdoor_desks(ctx) {
    const g = group('outdoor_desks');
    const spots = [[1.5, 9], [3.5, 9], [5.5, 9], [1.5, 11], [3.5, 11], [5.5, 11]];
    for (const [x, z] of spots) {
      g.add(box(kitMats.white, 1.3, 0.06, 0.7, x, 0.74, z), box(kitMats.steel, 0.06, 0.72, 0.6, x - 0.55, 0.36, z), box(kitMats.steel, 0.06, 0.72, 0.6, x + 0.55, 0.36, z));
      g.add(box(kitMats.black, 0.36, 0.02, 0.26, x, 0.78, z - 0.08));
    }
    const workers = people(spots.map(([x, z]) => [x, z + 0.62, Math.PI]), OFFICE, { clip: 'sit', talk: false });
    workers.children.forEach((p) => { if (!p.getObjectByName('Head')) { p.position.y = -0.35; p.rotation.x = 0.2; } });
    for (const [x, z] of spots) g.add(box(kitMats.steel, 0.4, 0.45, 0.4, x, 0.225, z + 0.75)); // stools
    g.add(workers);
    solid(ctx, 'outdoor_desks', 0.7, 6.3, 8.6, 11.4, 0.8);
    return g;
  },

  /** 9: "WE ARE THE TIDE, AND THE TIDE COMES BACK" carved down a glass tower. */
  speech_tower_words(ctx) {
    const g = group('speech_tower_words');
    const [x, z, w, h] = [6, -48, 16, 80];
    g.add(box(new THREE.MeshStandardMaterial({ color: 0x78b4d4, metalness: 0.75, roughness: 0.1 }), w, h, w, x, h / 2, z));
    const words = signPlane(signTexture(ctx.assets, 'assets/images/speech_words.png', t('signs.speechWords'), { w: 256, h: 2048, bg: '#5c8fa8', fg: '#f4f1e8', vertical: true }), 14, 25.3, 0.4);
    words.position.set(x, h - 18, z + w / 2 + 0.15);
    g.add(words);
    g.traverse((o) => { o.castShadow = false; });
    return g;
  },

  /** 9: Kearney in bronze on his crates. */
  kearney_statue(ctx) {
    const g = group('kearney_statue');
    const S = L.SPEAKER_CRATES;
    const low = plinth(1.4, 0.75, 1.4, { yaw: Math.PI / 2 });
    low.position.set(S.x, 0.375, S.z);
    const high = plinth(1.2, 0.75, 1.2, { yaw: Math.PI / 2 });
    high.position.set(S.x, 1.125, S.z);
    const s = statuePerson({ armUp: true, cap: true, scale: 1.3 });
    s.position.set(S.x, S.h, S.z);
    s.rotation.y = Math.PI / 2;
    g.add(low, high, s);
    solid(ctx, 'kearney_statue', S.x - 0.7, S.x + 0.7, S.z - 0.7, S.z + 0.7, 3.5);
    return g;
  },

  /** 9: a school group with their teacher, looking up at the words. */
  school_group(ctx) {
    const g = group('school_group');
    const kids = [];
    for (let i = 0; i < 8; i++) kids.push([-1 + (i % 4) * 0.9, -10.6 + Math.floor(i / 4) * 0.9, Math.PI]);
    g.add(people(kids, TOURISTS, { scale: 0.68 }));
    g.add(people([[2.6, -10.4, Math.PI - 0.4]], [0x3a5a3a]));
    return g;
  },

  /** 10: police officers dancing the Hobbs Jig in a circle. */
  dancing_police(ctx) {
    const g = group('dancing_police');
    const [cx, cz, r] = [6, -2.5, 1.9];
    const navy = new THREE.MeshStandardMaterial({ color: 0x1f2d4d, roughness: 0.8 });
    const helmetGeo = new THREE.CylinderGeometry(0.12, 0.24, 0.32, 10);
    const ring = people(Array.from({ length: 8 }, () => [0, 0, 0]), [0x1f2d4d], { clip: 'cheer', talk: false });
    ring.children.forEach((p) => {
      const h = new THREE.Mesh(helmetGeo, navy);
      h.position.y = 1.83;
      p.add(h);
    });
    g.add(ring);
    let time = 0;
    g.userData.update = (dt) => {
      time += dt;
      ring.children.forEach((p, i) => {
        const a = time * 0.9 + (i / 8) * Math.PI * 2;
        p.position.set(cx + Math.cos(a) * r, Math.abs(Math.sin(time * 8 + i)) * 0.22, cz + Math.sin(a) * r);
        p.rotation.y = -a + Math.sin(time * 4 + i) * 0.4;
      });
    };
    g.userData.update(0);
    return g;
  },

  /** 10: a free police tea stand. */
  police_tea_stand(ctx) {
    const g = group('police_tea_stand');
    const [x, z] = [9.6, -0.6];
    const blue = new THREE.MeshStandardMaterial({ color: 0x2c5aa0, roughness: 0.6 });
    g.add(box(blue, 2.2, 1.1, 1.0, x, 0.55, z), box(kitMats.white, 2.4, 0.06, 1.2, x, 1.13, z));
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), kitMats.white);
    pot.position.set(x - 0.5, 1.32, z);
    g.add(pot);
    const s = signPlane(signTexture(ctx.assets, 'assets/images/sign_police_tea.png', t('signs.policeTea').split(' — '), { bg: '#ffffff', fg: '#2c5aa0', border: '#2c5aa0' }), 2.4, 0.9, 0.3);
    s.position.set(x, 2.1, z);
    s.rotation.y = -Math.PI / 2;
    g.add(box(kitMats.steel, 0.06, 1.2, 0.06, x, 1.7, z), s);
    g.add(people([[x - 1.5, z + 0.3, Math.PI / 2]], [0x1f2d4d]));
    solid(ctx, 'police_tea_stand', x - 1.1, x + 1.1, z - 0.5, z + 0.5, 1.2);
    return g;
  },

  /** 10: bunting strung between the lamp posts. */
  bunting() {
    const g = group('bunting');
    const lamps = L.GAS_LAMPS;
    const pairs = [[4, 5], [3, 0], [5, 2], [5, 6], [3, 4]];
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.35, 0], 3));
    tri.computeVertexNormals();
    const flags = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8 }), 160);
    const colours = [0xd2493c, 0xf2f0ea, 0x2c5aa0, 0xf2c14e];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    let n = 0;
    for (const [a, b] of pairs) {
      const [ax, az] = lamps[a];
      const [bx, bz] = lamps[b];
      const len = Math.hypot(bx - ax, bz - az);
      const count = Math.min(32, Math.floor(len / 0.6));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(bx - ax, bz - az) + Math.PI / 2);
      for (let i = 1; i < count && n < 160; i++, n++) {
        const k = i / count;
        m.compose(new THREE.Vector3(ax + (bx - ax) * k, 4.3 - Math.sin(k * Math.PI) * 0.8, az + (bz - az) * k), q, new THREE.Vector3(1, 1, 1));
        flags.setMatrixAt(n, m);
        flags.setColorAt(n, new THREE.Color(colours[n % colours.length]));
      }
    }
    flags.count = n;
    g.add(flags);
    return g;
  },

  /** 11: a huge mural of the stranger on the flats. */
  traveller_mural(ctx) {
    const g = group('traveller_mural');
    const W = L.WAREHOUSE;
    const s = signPlane(strangerTexture(ctx, 'assets/images/mural_traveller.png', t('signs.stranger'), 1024, 576, ['#f2c14e', '#e0533d']), 8.4, 4.7, 0.3);
    s.position.set((W.minX + W.maxX) / 2, 6, W.maxZ + 0.06);
    g.add(s);
    return g;
  },

  /** 11: posters of the stranger everywhere. */
  traveller_posters(ctx) {
    const g = group('traveller_posters');
    const tex = strangerTexture(ctx, 'assets/images/poster_stranger.png', t('signs.stranger'), 512, 768, ['#2a9d8f', '#1d2b4a']);
    for (const [x, y, z, yaw] of [[13, 1.9, 5.94, Math.PI], [16.5, 1.9, 5.94, Math.PI], [9, 1.8, 17.94, Math.PI], [-10.94, 1.8, -8, Math.PI / 2], [5.4 - 0.02, 1.4, 15.8, -Math.PI / 2]]) {
      const p = signPlane(tex, 1.1, 1.65, 0.25);
      p.position.set(x, y, z);
      p.rotation.y = yaw;
      g.add(p);
    }
    return g;
  },

  /** 11: tourists in brass goggles. */
  goggle_tourists(ctx) {
    const g = group('goggle_tourists');
    const [px, pz] = L.POSE_MARK;
    g.add(people([[px + 1.8, pz + 1.2], [px - 1.4, pz + 1.6], [px + 0.6, pz - 1.8], [-14, 12.5], [-13, 13.2], [2, 4.5]].map(([x, z]) => [x, z, yawTo(x, z, px, pz)]), TOURISTS, { goggles: true }));
    return g;
  },

  /** 12: one pigeon in a tiny flat cap on the heritage crane. Bobs its head. */
  pigeon_in_cap() {
    const g = group('pigeon_in_cap');
    const grey = new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), grey);
    body.scale.set(1, 0.85, 1.4);
    body.position.y = 0.18;
    const head = new THREE.Group();
    head.position.set(0, 0.36, 0.17);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), grey);
    const beak = box(new THREE.MeshStandardMaterial({ color: 0xd8a040 }), 0.03, 0.03, 0.08, 0, 0, 0.1);
    beak.position.y = -0.01;
    const cap = box(new THREE.MeshStandardMaterial({ color: 0x4a3a2a }), 0.17, 0.035, 0.2, 0, 0.075, 0.03);
    head.add(skull, beak, cap);
    g.add(body, head);
    const [mx, mz] = L.CRANE.mast;
    g.position.set(mx + 1.15, L.CRANE.cabY + 2.6, mz + 1.15);
    g.rotation.y = Math.PI / 4;
    g.scale.setScalar(1.4);
    let time = 0;
    g.userData.update = (dt) => {
      time += dt;
      head.position.z = 0.17 + Math.max(0, Math.sin(time * 5)) * 0.05;
    };
    return g;
  },
};

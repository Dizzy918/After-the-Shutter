// Present-day dressing for endings 1–6 (GAME_DESIGN §10.2). Grey-box: primitives,
// bronze statues, signs. Group names match data/endings.json → dressing.
// Each builder: (ctx) => THREE.Group; ctx = { assets, colliders, photoTexture() }.
// Colliders added here use the tag `dress:<name>` and are only enabled while shown.
import * as THREE from 'three';
import { t } from '../core/text.js';
import { kitMats, signTexture, signPlane, box, plinth, statuePerson, statueHorse, people, yawTo } from './dressingKit.js';
import * as L from './layout.js';

const TOURISTS = [0xe0533d, 0x3d8bd9, 0xf2c14e, 0x5bb36a, 0x9b6bd1, 0xf08a5d, 0x2a9d8f];
const SUITS = [0x1c1c22, 0x26262e, 0x1a1d26];

/** Block movement (and the camera) with a dressing collider. */
function solid(ctx, name, minX, maxX, minZ, maxZ, maxY = 2.5) {
  ctx.colliders.addBox({ minX, maxX, minZ, maxZ, maxY, blocksCamera: maxY > 2, tag: `dress:${name}` });
}

function group(name) {
  const g = new THREE.Group();
  g.name = name;
  return g;
}

export const DRESSING_A = {
  /** 1: museum window with a waxwork of the traveller, spotlit; tourists photographing it. */
  museum_waxwork(ctx) {
    const g = group('museum_waxwork');
    const x0 = L.WAREHOUSE.maxX;
    const [z0, z1] = [7, 9.6];
    g.add(box(kitMats.slate, 1.3, 0.25, z1 - z0, x0 + 0.65, 0.125, (z0 + z1) / 2));
    g.add(box(kitMats.glass, 0.04, 2.8, z1 - z0, x0 + 1.3, 1.65, (z0 + z1) / 2));
    g.add(box(kitMats.slate, 1.35, 0.12, z1 - z0 + 0.1, x0 + 0.66, 3.1, (z0 + z1) / 2));
    const floorGlow = box(new THREE.MeshStandardMaterial({ color: 0x6a6258, emissive: 0xfff2d0, emissiveIntensity: 0.25 }), 1.1, 0.02, 1.2, x0 + 0.65, 0.26, 8.3);
    // Dressed as the traveller (player.js colours): dark coat and trousers, brown hair, brass goggles.
    const wax = statuePerson({ goggles: true, colours: { Shirt: 0x23262d, Pants: 0x1c1d22, Hair: 0x4a3020 }, scale: 1 });
    wax.position.set(x0 + 0.65, 0.26, 8.3);
    wax.rotation.y = Math.PI / 2;
    const poster = signPlane(signTexture(ctx.assets, 'assets/images/poster_mystery_man.png', t('signs.museum').split(' — '), { w: 512, h: 768, bg: '#1b1b22', fg: '#e8d29a' }), 1.6, 2.4);
    poster.position.set(x0 + 0.03, 4.6, 5.6);
    poster.rotation.y = Math.PI / 2;
    g.add(floorGlow, wax, poster);
    g.add(people([[x0 + 3.2, 7.4], [x0 + 3.6, 8.4], [x0 + 3.1, 9.4], [x0 + 4.2, 8.9]].map(([x, z]) => [x, z, yawTo(x, z, x0, 8.3)]), TOURISTS, { cameras: true }));
    solid(ctx, 'museum_waxwork', x0, x0 + 1.35, z0, z1, 3);
    return g;
  },

  /** 2: the tallest tower is matte black with HARTIGAN in huge letters. */
  hartigan_tower(ctx) {
    const g = group('hartigan_tower');
    const [x, z, w, h] = [-16, -62, 20, 138];
    g.add(box(kitMats.black, w, h, w, x, h / 2, z));
    for (let y = 8; y < h; y += 8) g.add(box(kitMats.slate, w + 0.3, 0.5, w + 0.3, x, y, z));
    const sign = signPlane(signTexture(ctx.assets, 'assets/images/sign_hartigan.png', t('signs.hartigan'), { bg: '#0b0b0d', fg: '#d4af37', cover: 4 }), w * 0.9, w * 0.9 * 0.25, 0.6);
    sign.position.set(x, h - 12, z + w / 2 + 0.2);
    g.add(sign);
    g.traverse((o) => { o.castShadow = false; });
    return g;
  },

  /** 2: a bronze Con Hartigan, cap tipped, in the middle of the plaza. */
  hartigan_statue(ctx) {
    const g = group('hartigan_statue');
    const [x, z] = [0, 8.6];
    const base = plinth(2, 1.4, 2, { text: ctx.name?.('gang'), yaw: Math.PI });
    base.position.set(x, 0.7, z);
    const s = statuePerson({ cap: true, armUp: true, scale: 1.5 });
    s.position.set(x, 1.4, z);
    s.rotation.y = Math.PI; // facing the river and the plaque
    g.add(base, s);
    solid(ctx, 'hartigan_statue', x - 1, x + 1, z - 1, z + 1, 4);
    return g;
  },

  /** 2: every shop sign says "Hartigan's …"; people in dark suits. */
  hartigan_signs(ctx) {
    const g = group('hartigan_signs');
    const names = t.list('signs.hartiganShops');
    const spots = [
      [7.5, 3.4, 17.92, Math.PI], [-9, 3.4, 19.92, Math.PI], [-10.92, 3.4, -4, Math.PI / 2], [10.92, 3.3, 15.5, -Math.PI / 2],
    ];
    spots.forEach(([x, y, z, yaw], i) => {
      const s = signPlane(signTexture(ctx.assets, null, names[i % Math.max(1, names.length)] ?? '', { bg: '#0b0b0d', fg: '#d4af37' }), 3.6, 0.8, 0.5);
      s.position.set(x, y, z);
      s.rotation.y = yaw;
      g.add(s);
    });
    g.add(people([[-2, 3, 0.4], [3, 1, -2.4], [6, 9, 3.1], [-5, -2, 1.2]], SUITS));
    return g;
  },

  /** 3: a crate-shaped tower dominating the skyline. */
  crate_tower(ctx) {
    const g = group('crate_tower');
    const [x, z, w, h] = [16, -60, 26, 86];
    let map = null;
    if (ctx.assets?.has('assets/textures/crate_wood.jpg')) {
      map = new THREE.TextureLoader().load(ctx.assets.url('assets/textures/crate_wood.jpg'));
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(3, 10);
    }
    g.add(box(new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0xb08a58, map, roughness: 0.8 }), w, h, w, x, h / 2, z));
    const frame = new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 0.8 });
    for (const y of [1, h - 1]) g.add(box(frame, w + 1, 2, w + 1, x, y, z));
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(frame, 2, h, 2, x + (dx * w) / 2, h / 2, z + (dz * w) / 2));
    const brace = box(frame, 1.6, Math.hypot(w, h * 0.6), 1.2, x, h / 2, z + w / 2 + 0.5);
    brace.rotation.z = Math.atan2(w, h * 0.6);
    g.add(brace);
    g.traverse((o) => { o.castShadow = false; });
    return g;
  },

  /** 3: a giant billboard of the 1926 photo (just a crate) on the east building. */
  crate_billboard(ctx) {
    const g = group('crate_billboard');
    const x = 19.85;
    const z = -6;
    g.add(box(kitMats.slate, 0.3, 6.6, 8.6, x + 0.1, 6.5, z));
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.15 });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), mat);
    photo.position.set(x - 0.1, 6.5, z);
    photo.rotation.y = -Math.PI / 2;
    g.add(photo);
    const caption = signPlane(signTexture(ctx.assets, null, t('signs.crateBillboard'), { bg: '#f2ead8', fg: '#2a2218' }), 8, 1);
    caption.position.set(x - 0.1, 2.9, z);
    caption.rotation.y = -Math.PI / 2;
    g.add(caption);
    // The photo is the player's own (set each time the ending is shown).
    g.userData.onShow = () => {
      const tex = ctx.photoTexture?.();
      mat.map = tex ?? null;
      mat.emissiveMap = tex ?? null;
      mat.color.set(tex ? 0xffffff : 0x8a7a5a);
      mat.needsUpdate = true;
    };
    return g;
  },

  /** 3: a replica crate on a plinth where it landed; tourists posing. */
  crate_replica(ctx) {
    const g = group('crate_replica');
    const [x, z] = L.CRATE_LANDING;
    const base = plinth(2, 0.5, 2);
    base.position.set(x, 0.25, z);
    g.add(base, box(new THREE.MeshStandardMaterial({ color: 0x9a7a50, roughness: 0.8 }), 1.2, 1.2, 1.2, x, 1.1, z));
    g.add(people([[x + 1.6, z + 0.6, yawTo(x + 1.6, z + 0.6, x + 4, z + 2)], [x - 1.5, z + 1, yawTo(x - 1.5, z + 1, x - 2, z + 4)], [x + 2.6, z + 3.2, yawTo(x + 2.6, z + 3.2, x, z)]], TOURISTS, { cameras: true }));
    solid(ctx, 'crate_replica', x - 1, x + 1, z - 1, z + 1, 1.7);
    return g;
  },

  /** 4: the warehouse is a famous gin distillery: sign, copper stills, bottles, a queue. */
  gin_distillery(ctx) {
    const g = group('gin_distillery');
    const x0 = L.WAREHOUSE.maxX;
    const sign = signPlane(signTexture(ctx.assets, 'assets/images/sign_dockers_gin.png', t('signs.dockersGin').split(' — '), { bg: '#2a1a10', fg: '#e09a5a', crop: [0.22, 0.33, 0.78, 0.72], cover: 7 / 2.1 }), 7, 2.1, 0.5);
    sign.position.set(x0 + 0.2, 4.8, 1);
    sign.rotation.y = Math.PI / 2;
    g.add(sign);
    for (const z of [-7.5, -5.2]) {
      g.add(box(kitMats.copper, 1.2, 2.2, 1.2, x0 + 1.2, 1.1, z));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kitMats.copper);
      dome.position.set(x0 + 1.2, 2.2, z);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), kitMats.copper);
      pipe.position.set(x0 + 1.2, 3.0, z + 0.6);
      pipe.rotation.x = 1.0;
      g.add(dome, pipe);
      solid(ctx, 'gin_distillery', x0 + 0.5, x0 + 1.9, z - 0.7, z + 0.7, 2.8);
    }
    const bottle = new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8);
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8c0, roughness: 0.1, metalness: 0.1 });
    const bottles = new THREE.InstancedMesh(bottle, glass, 48);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 48; i++) {
      m.makeTranslation(x0 + 0.9 + (i % 4) * 0.18, 0.95 + Math.floor(i / 24) * 0.32, 7 + (Math.floor(i / 4) % 6) * 0.18);
      bottles.setMatrixAt(i, m);
    }
    g.add(box(kitMats.wood, 0.9, 0.8, 1.3, x0 + 1.17, 0.4, 7.45), bottles);
    solid(ctx, 'gin_distillery', x0 + 0.6, x0 + 1.7, 6.7, 8.2, 1.3);
    g.add(people([0, 1, 2, 3, 4, 5].map((i) => [x0 + 2.4, -0.5 + i * 0.8, -Math.PI / 2 + (i === 0 ? 0.6 : 0)]), TOURISTS));
    return g;
  },

  /** 5: a giant rearing bronze horse in the middle of the plaza; a dog at her feet. */
  horse_statue(ctx) {
    const g = group('horse_statue');
    const [x, z] = [1, -3.6];
    const facing = yawTo(x, z, 7, -9);
    const base = plinth(2.2, 1.4, 3.6, { text: ctx.name?.('horse'), yaw: facing });
    base.position.set(x, 0.7, z);
    const horse = statueHorse(1.6);
    horse.position.set(x, 1.4, z);
    horse.rotation.y = facing;
    const dog = box(kitMats.bronze, 0.3, 0.35, 0.65, x - 1.4, 1.58, z + 0.4);
    g.add(base, horse, dog);
    solid(ctx, 'horse_statue', x - 1.9, x + 1.9, z - 1.4, z + 1.4, 5);
    return g;
  },

  /** 5: the street signs read HORSE WHARF. */
  horse_wharf_signs(ctx) {
    const g = group('horse_wharf_signs');
    const label = `${t('signs.horseWharf')}  ${t('signs.horseWharfPostcode')}`.trim();
    const tex = signTexture(ctx.assets, 'assets/images/sign_horse_wharf.png', label, { bg: '#f6f4ee', fg: '#111111', border: '#111111' });
    for (const [x, y, z, yaw] of [[5.5, 3.2, 17.94, Math.PI], [10.94, 3, 16.5, -Math.PI / 2], [-10.94, 3, -6, Math.PI / 2], [-13.94, 3, 12, Math.PI / 2]]) {
      const s = signPlane(tex, 2.2, 0.94, 0.3);
      s.position.set(x, y, z);
      s.rotation.y = yaw;
      g.add(s);
    }
    return g;
  },

  /** 6: a statue of Pemberton in his driving coat, hand raised. */
  pemberton_statue(ctx) {
    const g = group('pemberton_statue');
    const [x, z] = [6, -9.6];
    const base = plinth(1.8, 1.3, 1.8, { text: ctx.name?.('driver'), yaw: Math.PI });
    base.position.set(x, 0.65, z);
    const s = statuePerson({ armUp: true, scale: 1.5 });
    s.position.set(x, 1.3, z);
    s.rotation.y = Math.PI;
    g.add(base, s);
    solid(ctx, 'pemberton_statue', x - 0.9, x + 0.9, z - 0.9, z + 0.9, 4);
    return g;
  },

  /** 6: centenary banners on every lamp post. */
  pemberton_banners(ctx) {
    const g = group('pemberton_banners');
    const tex = signTexture(ctx.assets, 'assets/images/banner_pemberton.png', t('signs.pembertonBanner').split(' — '), { w: 1024, h: 512, bg: '#a8282a', fg: '#f4e6c8', border: '#f4e6c8', crop: [0.02, 0.17, 0.98, 0.51], cover: 1.6 / 0.85 });
    for (const [x, z] of L.GAS_LAMPS) {
      const b = signPlane(tex, 1.6, 0.85, 0.3);
      b.position.set(x + 0.9, 3.3, z);
      b.rotation.y = yawTo(x, z, 0, 4);
      g.add(b);
    }
    return g;
  },

  /** 6: the gastropub is renamed The Pemberton Arms. */
  pemberton_pub_sign(ctx) {
    const g = group('pemberton_pub_sign');
    const s = signPlane(signTexture(ctx.assets, null, t('signs.pembertonArms'), { bg: '#1f2d4a', fg: '#d4af37' }), 6.3, 0.8, 0.4);
    // In front of (and wider than) the baseline "THE ANCHOR" fascia sign, which it replaces.
    s.position.set(L.PUB.minX - 0.16, 3.3, L.PUB.door[1]);
    s.rotation.y = -Math.PI / 2;
    g.add(s);
    return g;
  },
};

// Building blocks for the present-day ending dressing (grey-box): signs,
// bronze statues on plinths, simple people, towers. Signs use the assets
// teammate's image when it exists (ASSETS.md §3), otherwise text drawn on a canvas.
import * as THREE from 'three';
import { HUMAN_HEIGHT, HUMAN_RADIUS } from '../npc/placeholders.js';
import { posedGeometry, vertexColourMaterial, riggedModel } from '../core/models.js';
import { attachToHead } from '../npc/placeholders.js';
import { createGestures } from '../npc/gestures.js';
import { createHeadLook } from '../npc/headLook.js';
import { buildGoggles, wearGoggles } from '../npc/goggles.js';
import { presentOutfit } from '../npc/ambient.js';

/** Posed model geometry, cached (statues and standing people share them). */
const poseCache = new Map();
function posed(model, colours, clip, time) {
  const key = `${model}|${clip}|${time}|${JSON.stringify(colours)}`;
  if (!poseCache.has(key)) poseCache.set(key, posedGeometry(model, colours, clip, time));
  return poseCache.get(key);
}

export const kitMats = {
  bronze: new THREE.MeshStandardMaterial({ color: 0x8c6a3f, metalness: 0.8, roughness: 0.35 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xb8653a, metalness: 0.8, roughness: 0.35 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.85 }),
  slate: new THREE.MeshStandardMaterial({ color: 0x2e333a, roughness: 0.6 }),
  black: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.6, roughness: 0.25 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa4ac, metalness: 0.8, roughness: 0.35 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ color: 0xa77d50, roughness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.08, depthWrite: false, envMapIntensity: 0.25 }), // clear shop glass: a faint darkening plus reflections (a light tint washes out what's behind)
  brass: new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 0.85, roughness: 0.3 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xd8c0a0, roughness: 0.8 }),
};

const personGeo = new THREE.CapsuleGeometry(HUMAN_RADIUS, HUMAN_HEIGHT - HUMAN_RADIUS * 2, 4, 10);
personGeo.translate(0, HUMAN_HEIGHT / 2, 0);
const headGeo = new THREE.SphereGeometry(0.17, 12, 8);
const colourMats = new Map();
const matFor = (c) => {
  if (!colourMats.has(c)) colourMats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
  return colourMats.get(c);
};

/** A canvas, or null outside the browser (unit tests). */
function canvas2d(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Texture for a sign: the image file if the assets teammate has made it, else drawn text.
 * @param {{ has: (p: string) => boolean, url: (p: string) => string } | null} assets
 * @param {string | null} imagePath e.g. 'assets/images/sign_hartigan.png'
 *   (o.crop = [x0, y0, x1, y1] part of the image to show; o.cover = plane aspect to fill without stretching)
 * @param {string | string[]} text one line or several
 * @param {{ w?: number, h?: number, bg?: string, fg?: string, font?: string, vertical?: boolean, border?: string }} [o]
 */
export function signTexture(assets, imagePath, text, o = {}) {
  if (imagePath && assets?.has(imagePath)) {
    const tex = new THREE.TextureLoader().load(assets.url(imagePath), (t) => {
      if (o.cover) coverCrop(t, o.crop ?? [0, 0, 1, 1], o.cover);
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    // Many images are a whole shopfront / scene with the sign in one part (MANIFEST.md): crop to it.
    if (o.crop) setCrop(tex, o.crop);
    return tex;
  }
  const w = o.w ?? 1024;
  const h = o.h ?? 256;
  const c = canvas2d(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = o.bg ?? '#1d2b4a';
  ctx.fillRect(0, 0, w, h);
  if (o.border) {
    ctx.strokeStyle = o.border;
    ctx.lineWidth = Math.max(4, h * 0.03);
    ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2);
  }
  ctx.fillStyle = o.fg ?? '#f2d08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = Array.isArray(text) ? text : [text];
  if (o.vertical) {
    const chars = lines.join(' ').split('');
    const step = h / (chars.length + 1);
    ctx.font = `700 ${Math.floor(Math.min(step * 0.9, w * 0.8))}px ${o.font ?? 'Georgia, serif'}`;
    chars.forEach((ch, i) => ctx.fillText(ch, w / 2, step * (i + 1)));
  } else {
    const size = Math.floor(Math.min(h / (lines.length + 0.4), (w * 1.6) / Math.max(...lines.map((l) => l.length), 1)));
    ctx.font = `700 ${size}px ${o.font ?? 'Georgia, serif'}`;
    lines.forEach((l, i) => ctx.fillText(l, w / 2, (h / (lines.length + 1)) * (i + 1)));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Show only [x0, y0, x1, y1] of the image (fractions, y from the top). */
function setCrop(tex, [x0, y0, x1, y1]) {
  tex.repeat.set(x1 - x0, y1 - y0);
  tex.offset.set(x0, 1 - y1);
}

/** Shrink a crop (centred) so it fills a plane of aspect w/h without stretching. */
function coverCrop(tex, crop, aspect) {
  const img = tex.image;
  if (!img?.width) return;
  let [x0, y0, x1, y1] = crop;
  const a = ((x1 - x0) * img.width) / ((y1 - y0) * img.height);
  if (a > aspect) {
    const w = ((x1 - x0) * aspect) / a;
    const cx = (x0 + x1) / 2;
    [x0, x1] = [cx - w / 2, cx + w / 2];
  } else {
    const h = ((y1 - y0) * a) / aspect;
    const cy = (y0 + y1) / 2;
    [y0, y1] = [cy - h / 2, cy + h / 2];
  }
  setCrop(tex, [x0, y0, x1, y1]);
}

/** Flat sign facing +Z (rotate the result to face elsewhere). */
export function signPlane(texture, w, h, glow = 0.25) {
  const mat = new THREE.MeshStandardMaterial({
    color: texture ? 0xffffff : 0x444444, map: texture, roughness: 0.6,
    emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: texture ? glow : 0, side: THREE.DoubleSide,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

export function box(mat, w, h, d, x = 0, y = h / 2, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Portland-stone look for plinths (the concrete-render texture), loaded once in the browser. */
let stoneLoaded = false;
function stoneTexture() {
  if (stoneLoaded || typeof document === 'undefined') return;
  stoneLoaded = true;
  const t = new THREE.TextureLoader().load('./assets/textures/render_concrete.jpg');
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  kitMats.stone.map = t;
  kitMats.stone.color.set(0xe8e2d4);
  kitMats.stone.needsUpdate = true;
}

/** Carved capitals on stone: dark cut letters with a light lower edge. */
function inscriptionTexture(text) {
  const c = canvas2d(1024, 192);
  if (!c) return null;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  let size = 92;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = () => `600 ${size}px 'Playfair Display', Georgia, serif`;
  g.font = font();
  const spaced = text.toUpperCase().split('').join(String.fromCharCode(8202));
  while (g.measureText(spaced).width > c.width * 0.92 && size > 30) {
    size -= 4;
    g.font = font();
  }
  g.fillStyle = 'rgba(255,250,240,0.55)';
  g.fillText(spaced, c.width / 2 + 1, c.height / 2 + 3);
  g.fillStyle = 'rgba(40,36,30,0.85)';
  g.fillText(spaced, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * A stone pedestal: two steps, the die, a moulded cornice, and (optionally) a
 * name carved on the front. Origin at its centre (callers set y = h / 2).
 * @param {{ text?: string, yaw?: number }} [o] yaw turns the carved face (+Z) towards the viewer
 */
export function plinth(w, h, d, o = {}) {
  stoneTexture();
  const g = new THREE.Group();
  const m = kitMats.stone;
  const y0 = -h / 2;
  if (h < 1.1) {
    // Low block: a slab with a chamfer-ish cap.
    g.add(box(m, w, h - 0.1, d, 0, y0 + (h - 0.1) / 2), box(m, w + 0.14, 0.1, d + 0.14, 0, y0 + h - 0.05));
    g.rotation.y = o.yaw ?? 0;
    return g;
  }
  const die = h - 0.75;
  g.add(
    box(m, w + 0.5, 0.25, d + 0.5, 0, y0 + 0.125),
    box(m, w + 0.24, 0.2, d + 0.24, 0, y0 + 0.35),
    box(m, w, die, d, 0, y0 + 0.45 + die / 2),
    box(m, w + 0.16, 0.08, d + 0.16, 0, y0 + 0.45 + die + 0.04),
    box(m, w + 0.3, 0.22, d + 0.3, 0, y0 + h - 0.11),
  );
  const tex = o.text ? inscriptionTexture(o.text) : null;
  if (tex) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, (w * 0.86 * 192) / 1024), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, depthWrite: false }));
    plate.position.set(0, y0 + 0.45 + die * 0.55, d / 2 + 0.006);
    g.add(plate);
  }
  g.rotation.y = o.yaw ?? 0;
  return g;
}

/**
 * A bronze person (Con tipping his cap, Pemberton with a hand raised, Kearney speaking…).
 * @param {{ armUp?: boolean, cap?: boolean, goggles?: boolean, mat?: THREE.Material, colours?: Record<string, number>, scale?: number }} [o]
 *   colours: painted like a person (a waxwork) instead of one material
 */
export function statuePerson(o = {}) {
  const mat = o.mat ?? kitMats.bronze;
  const g = new THREE.Group();
  const model = posed(o.cap || o.colours ? 'human' : 'human_suit', o.colours ?? {}, o.armUp ? 'cheer' : 'idle', o.armUp ? 0.45 : 0.3);
  if (model) {
    g.add(new THREE.Mesh(model, o.colours ? vertexColourMaterial : mat));
    if (o.cap) g.add(box(mat, 0.28, 0.05, 0.3, 0, 1.73, 0.03));
    if (o.goggles) g.add(o.colours || o.mat ? buildGoggles() : buildGoggles({ metal: mat, strap: mat })); // a waxwork wears the real brass
    g.scale.setScalar(o.scale ?? 1.6);
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return g;
  }
  const body = new THREE.Mesh(personGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.y = HUMAN_HEIGHT + 0.05;
  g.add(body, head);
  if (o.armUp) {
    const arm = box(mat, 0.12, 0.75, 0.12, 0.36, HUMAN_HEIGHT + 0.15, 0.05);
    arm.rotation.z = -0.35;
    g.add(arm);
  }
  if (o.cap) g.add(box(mat, 0.42, 0.07, 0.46, 0, HUMAN_HEIGHT + 0.2, 0.06));
  if (o.goggles) {
    const gog = buildGoggles({ metal: mat, strap: mat });
    gog.position.set(0, HUMAN_HEIGHT - 0.1, HUMAN_RADIUS - 0.12);
    g.add(gog);
  }
  g.scale.setScalar(o.scale ?? 1.6);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

/** A rearing bronze horse on its plinth (forward = +Z). */
export function statueHorse(scale = 2.2) {
  const g = new THREE.Group();
  const m = kitMats.bronze;
  const model = posed('horse', {}, 'jump', 0.35);
  if (model) {
    const mesh = new THREE.Mesh(model, m);
    mesh.castShadow = true;
    g.add(mesh);
    g.scale.setScalar(scale);
    return g;
  }
  const body = box(m, 0.8, 1.0, 2.2, 0, 1.6, 0);
  body.rotation.x = -0.55;
  const neck = box(m, 0.4, 1.1, 0.5, 0, 2.6, 0.95);
  neck.rotation.x = -0.25;
  const head = box(m, 0.35, 0.45, 0.8, 0, 3.15, 1.25);
  const legs = [[-0.25, -0.7], [0.25, -0.7]].map(([x, z]) => box(m, 0.18, 1.2, 0.18, x, 0.6, z));
  const front = [[-0.25, 0.9], [0.25, 0.9]].map(([x, z]) => {
    const l = box(m, 0.16, 0.9, 0.16, x, 2.0, z);
    l.rotation.x = -1.0;
    return l;
  });
  g.add(body, neck, head, ...legs, ...front);
  g.scale.setScalar(scale);
  return g;
}

/**
 * People in the present-day dressing: real animated people (idle, glancing at
 * you, now and then talking with their hands) when the models exist, else
 * grey-box figures. Each child of the returned group is one person (callers
 * may move, tilt or decorate them).
 * @param {number[][]} spots [[x, z, facingYaw?], …]
 * @param {number[]} colours cycled (their tops)
 * @param {{ scale?: number, goggles?: boolean, cameras?: boolean, hiVis?: boolean, clip?: string, talk?: boolean }} [o]
 *   clip: 'idle' (default), 'sit' (held seated), 'cheer'
 */
export function people(spots, colours, o = {}) {
  const g = new THREE.Group();
  const live = [];
  spots.forEach(([x, z, yaw = 0], i) => {
    const p = new THREE.Group();
    const colour = colours[i % colours.length];
    const outfit = presentOutfit(300 + i * 13 + colours.length);
    const model = i % 2 ? 'human' : 'human_female_casual';
    const rig = riggedModel(model, { ...outfit.colours, Shirt: o.hiVis ? 0xff8a1e : colour, Pants: i % 3 ? 0x2b3a55 : 0x3a3a3a });
    if (rig) {
      rig.object.scale.multiplyScalar(outfit.scale);
      rig.object.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      p.add(rig.object);
      if (o.goggles) wearGoggles(rig, { shadows: false });
      if (o.cameras) p.add(box(kitMats.black, 0.14, 0.1, 0.08, 0.06, 1.25, 0.2));
      const clipName = o.clip ?? 'idle';
      const clip = rig.clips.find((c) => c.name === clipName) ?? rig.clips.find((c) => c.name === 'idle');
      if (clip) {
        const a = rig.mixer.clipAction(clip).play();
        a.time = clipName === 'sit' ? clip.duration * 0.5 : Math.random() * clip.duration;
        if (clipName === 'sit') a.timeScale = 0;
        else a.timeScale = 0.85 + Math.random() * 0.3;
      }
      live.push({ p, rig, gest: createGestures(rig.object), head: createHeadLook(rig.object), next: 1 + Math.random() * 5 });
    } else {
      const posedGeo = posed(model, { Shirt: colour, Pants: i % 3 ? 0x2b3a55 : 0x3a3a3a }, 'idle', (i % 4) * 0.7);
      if (posedGeo) {
        const m = new THREE.Mesh(posedGeo, vertexColourMaterial);
        m.castShadow = true;
        p.add(m);
      } else {
        const body = new THREE.Mesh(personGeo, matFor(colour));
        body.castShadow = true;
        const head = new THREE.Mesh(headGeo, kitMats.skin);
        head.position.y = HUMAN_HEIGHT - 0.12;
        p.add(body, head);
      }
      if (o.goggles) {
        const gog = buildGoggles({ shadows: false });
        gog.position.set(0, HUMAN_HEIGHT - 0.05, 0.18);
        p.add(gog);
      }
      if (o.cameras) p.add(box(kitMats.black, 0.16, 0.11, 0.08, 0.08, 1.45, 0.34));
      if (o.hiVis) p.add(box(matFor(0xff8a1e), 0.64, 0.5, 0.64, 0, 1.1, 0));
    }
    p.position.set(x, 0, z);
    p.rotation.y = yaw;
    p.scale.setScalar(o.scale ?? 1);
    p.userData.phase = i * 0.7;
    g.add(p);
  });
  if (live.length) {
    /** Called every frame by the present world for active dressing (with the player's position). */
    g.userData.tick = (dt, player) => {
      for (const l of live) {
        l.rig.mixer.update(dt);
        l.next -= dt;
        if (l.next <= 0) {
          l.next = 3 + Math.random() * 6;
          if (o.talk !== false && o.clip !== 'cheer' && Math.random() < 0.5) l.gest.start(Math.random() < 0.6 ? 'talk' : 'explain', 1.8 + Math.random() * 1.6, { left: Math.random() < 0.4 });
        }
        l.gest.update(dt, l.p);
        const near = player && Math.hypot(player.x - l.p.position.x, player.z - l.p.position.z) < 4.5;
        l.head.update(dt, near ? { x: player.x, y: 1.6, z: player.z } : null, l.p);
      }
    };
  }
  return g;
}

/** Yaw that makes +Z face from (x, z) towards (tx, tz). */
export const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

// Ambient present-day people (joggers, tourists, office workers, a cyclist):
// grey-box capsules looping simple routes. Not interactable; they block the
// player like any other body.
import * as THREE from 'three';
import { t } from '../core/text.js';
import { riggedModel } from '../core/models.js';
import { createGestures } from './gestures.js';
import { createHeadLook } from './headLook.js';

/** Realistic ranges for a London crowd (shared with the 1926 dockers). */
export const SKIN_TONES = [0xf0c8a4, 0xe2b08c, 0xcf9a74, 0xb47c58, 0x96603f, 0x75482e, 0x5a3624];
export const HAIR_COLOURS = [0x1a1410, 0x2a1e14, 0x3a2418, 0x4a3020, 0x6a4a2a, 0x8a6a40, 0xb08a58, 0x8a8478, 0xc8c2b8];
const TOPS = [0x2b3240, 0x3c4a5c, 0x1e1f24, 0x5a5f48, 0x7a2f2c, 0xd8d6d0, 0x8a8f96, 0x6a5a6e, 0x2f4f4a, 0xb8a27a, 0x4a3a30, 0x9aa6b4, 0xe2ddd2];
const BOTTOMS = [0x222831, 0x2b3a55, 0x3a4a66, 0x1e1e22, 0x4a4640, 0xb8ae9c, 0x5a5048, 0x2a2a2a];

/**
 * A plausible present-day outfit for person `i` (seeded, so it's the same every visit). Pure.
 * @returns {{ model: string, colours: Record<string, number>, scale: number }}
 */
export function presentOutfit(i, suit = false) {
  let seed = 97 + i * 7919;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const model = suit ? 'human_suit' : rnd() < 0.5 ? 'human_female_casual' : 'human';
  const colours = { Shirt: pick(TOPS), Pants: pick(BOTTOMS), Hair: pick(HAIR_COLOURS), Skin: pick(SKIN_TONES) };
  if (model === 'human_female_casual') Object.assign(colours, { HairBase: colours.Hair, Shoes: pick([0x1e1e22, 0xe8e4dc, 0x6a4a30]) });
  if (suit) Object.assign(colours, { Shirt: pick([0x1e2430, 0x2a2a2e, 0x3a3e46, 0x4a4238]), Pants: 0x24262c, Details: 0xe8e8e4, TieTexture: pick([0x6a2a2a, 0x2a3a5a, 0x3a3a3a]) });
  return { model, colours, scale: 0.93 + rnd() * 0.14 };
}

/** Loops on the present plaza, chosen to clear planters, tables and the kiosk. */
export const PRESENT_ROUTES = [
  { colour: 0xe0533d, speed: 3.0, route: [[-10, -15.6], [18.5, -15.6], [18.5, -14.4], [-10, -14.4]] }, // jogger
  { colour: 0x3d8bd9, speed: 4.5, route: [[-10, -13.2], [18, -13.2], [18, -12.2], [-10, -12.2]], height: 1.55 }, // cyclist
  { colour: 0xf2c14e, speed: 1.1, route: [[-4, 8], [5, 3], [9, -5], [0, -7], [-6, 1]] }, // tourists
  { colour: 0xf08a5d, speed: 1.1, route: [[-3.6, 8.5], [5.4, 3.4], [9.4, -4.6], [0.4, -6.6], [-5.6, 1.4]], start: 0.4 },
  { colour: 0x5bb36a, speed: 1.4, route: [[-9, 16], [2, 16], [7, 5], [-8, -3]], suit: true }, // office worker
  { colour: 0x9b6bd1, speed: 1.2, route: [[11, -3], [17, -3], [17, -6], [11, -6]] }, // dog walker
  { colour: 0x2a9d8f, speed: 1.0, route: [[-3, 12], [4, 12], [4, 7], [-3, 7]], start: 2 },
];

/**
 * @param {THREE.Scene} scene
 * @param {import('../world/colliders.js').Colliders} colliders
 * @param {typeof PRESENT_ROUTES} routes
 * @param {{ say: Function } | null} [speech] speech captions (optional: absent in tests)
 */
export function createAmbientWalkers(scene, colliders, routes, speech = null) {
  let chatter = 5;
  const geo = new THREE.CapsuleGeometry(0.28, 1.1, 4, 10);
  geo.translate(0, 0.83, 0);
  const walkers = routes.map((r, i) => {
    const outfit = presentOutfit(i, !!r.suit);
    const rig = riggedModel(outfit.model, outfit.colours);
    rig?.object.scale.multiplyScalar(outfit.scale);
    /** @type {THREE.Object3D} */
    let mesh;
    if (rig) {
      mesh = new THREE.Group();
      mesh.add(rig.object);
      const clip = rig.clips.find((c) => c.name === (r.speed > 2.5 ? 'run' : 'walk'));
      if (clip) {
        const a = rig.mixer.clipAction(clip).play();
        a.time = Math.random() * clip.duration;
        a.timeScale = r.speed > 2.5 ? r.speed / 4.2 : r.speed / 1.3;
      }
    } else {
      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: r.colour, roughness: 0.7 }));
      mesh.castShadow = true;
      if (r.height) mesh.scale.y = r.height / 1.66;
    }
    scene.add(mesh);
    const pts = r.route.map(([x, z]) => new THREE.Vector2(x, z));
    const collider = colliders.addCircle({ x: pts[0].x, z: pts[0].y, r: 0.3, maxY: 2, tag: 'ambient' });
    const w = { mesh, pts, speed: r.speed, seg: 0, t: r.start ?? 0, collider, mixer: rig?.mixer ?? null };
    place(w, 0);
    return w;
  });

  /** Advance `w` along its loop by `dist` metres. */
  function place(w, dist) {
    let remaining = dist + w.t;
    for (let guard = 0; guard < 32; guard++) {
      const a = w.pts[w.seg];
      const b = w.pts[(w.seg + 1) % w.pts.length];
      const len = a.distanceTo(b);
      if (remaining <= len) {
        w.t = remaining;
        const k = remaining / len;
        const x = a.x + (b.x - a.x) * k;
        const z = a.y + (b.y - a.y) * k;
        w.mesh.position.set(x, 0, z);
        w.mesh.rotation.y = Math.atan2(b.x - a.x, b.y - a.y);
        w.collider.x = x;
        w.collider.z = z;
        return;
      }
      remaining -= len;
      w.seg = (w.seg + 1) % w.pts.length;
    }
  }

  const loiterers = createLoiterers(scene, colliders);
  return {
    update(dt, player) {
      for (const w of walkers) {
        place(w, w.speed * dt);
        w.mixer?.update(dt);
      }
      loiterers.update(dt, player);
      chatter -= dt;
      if (chatter <= 0 && speech) {
        chatter = 8 + Math.random() * 7;
        const lines = t.list('ambient.present');
        const w = walkers[Math.floor(Math.random() * walkers.length)];
        if (lines.length && w) speech.say(w.mesh, lines[Math.floor(Math.random() * lines.length)], { height: 2.2 });
      }
    },
  };
}

/**
 * People who stay put today: on the benches, at the café tables, chatting by
 * the railing, queueing at the kiosk. [x, z, yaw, what]
 */
export const PRESENT_SPOTS = [
  [-7.3, -7.85, 0, 'sit'], [15.9, -7.85, 0, 'sit'], [-5.6, 12.05, Math.PI, 'sit'],
  [9.55, 8.3, -Math.PI / 2, 'sit'], [8.05, 13.2, Math.PI / 2, 'sit'],
  // The chatting pair stands on the riverside walkway (they used to overlap the heritage crane's base).
  [-6.3, -16.9, 0.9, 'chat'], [-5.5, -16.3, 0.9 + Math.PI, 'chat'],
  [6.5, 14.3, 0, 'queue'],
];

function createLoiterers(scene, colliders) {
  const people = [];
  PRESENT_SPOTS.forEach(([x, z, yaw, what], i) => {
    const outfit = presentOutfit(100 + i, what === 'queue' || i === 1);
    const rig = riggedModel(outfit.model, outfit.colours);
    if (!rig) return;
    rig.object.scale.multiplyScalar(outfit.scale);
    rig.object.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    const root = new THREE.Group();
    root.add(rig.object);
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    scene.add(root);
    const clip = rig.clips.find((c) => c.name === (what === 'sit' ? 'sit' : 'idle'));
    if (clip) {
      const a = rig.mixer.clipAction(clip).play();
      a.time = what === 'sit' ? clip.duration * 0.5 : Math.random() * clip.duration;
      // Sitting: hold the seated middle of the clip rather than standing up again.
      if (what === 'sit') a.timeScale = 0;
    }
    if (what !== 'sit') colliders.addCircle({ x, z, r: 0.3, maxY: 2, tag: 'ambient' });
    people.push({ root, rig, what, gest: createGestures(rig.object), head: createHeadLook(rig.object), next: 1 + Math.random() * 3, i });
  });
  return {
    update(dt, player) {
      for (const p of people) {
        p.rig.mixer.update(dt);
        p.next -= dt;
        if (p.next <= 0) {
          p.next = 2.5 + Math.random() * 4;
          if (p.what === 'chat') p.gest.start(Math.random() < 0.6 ? 'talk' : 'explain', 2 + Math.random() * 2, { left: Math.random() < 0.4 });
          else if (p.what === 'sit' && Math.random() < 0.4) p.gest.start('drink', 1.6);
        }
        p.gest.update(dt, p.root);
        const near = player && Math.hypot(player.x - p.root.position.x, player.z - p.root.position.z) < 4;
        p.head.update(dt, near ? { x: player.x, y: 1.6, z: player.z } : null, p.root);
      }
    },
  };
}

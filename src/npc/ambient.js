// Ambient present-day people (joggers, tourists, office workers, a cyclist):
// grey-box capsules looping simple routes. Not interactable; they block the
// player like any other body.
import * as THREE from 'three';
import { t } from '../core/text.js';
import { riggedModel } from '../core/models.js';

/** Present-day outfits on the shared human rig (used when the model files exist). */
const OUTFITS = [
  { model: 'human_female_casual', colours: { Shirt: 0xe0533d, Pants: 0x2b3a55, Hair: 0x3a2418 } },
  { model: 'human', colours: { Shirt: 0x3d8bd9, Pants: 0x222831, Hair: 0x1a1410 } },
  { model: 'human_female_casual', colours: { Shirt: 0xf2c14e, Pants: 0x6a8caf, Hair: 0x8a5a2a } },
  { model: 'human', colours: { Shirt: 0xf08a5d, Pants: 0xd8cfc0, Hair: 0x4a3020 } },
  { model: 'human', colours: { Shirt: 0xe8e8e8, Pants: 0x1e2a44, Hair: 0x2a2018 } },
  { model: 'human_female_casual', colours: { Shirt: 0x9b6bd1, Pants: 0x2a2a2a, Hair: 0xb08040 } },
  { model: 'human_female_casual', colours: { Shirt: 0x2a9d8f, Pants: 0xe8e0d0, Hair: 0x1a1410 } },
];

/** Loops on the present plaza, chosen to clear planters, tables and the kiosk. */
export const PRESENT_ROUTES = [
  { colour: 0xe0533d, speed: 3.0, route: [[-10, -15.6], [18.5, -15.6], [18.5, -14.4], [-10, -14.4]] }, // jogger
  { colour: 0x3d8bd9, speed: 4.5, route: [[-10, -13.2], [18, -13.2], [18, -12.2], [-10, -12.2]], height: 1.55 }, // cyclist
  { colour: 0xf2c14e, speed: 1.1, route: [[-4, 8], [5, 3], [9, -5], [0, -7], [-6, 1]] }, // tourists
  { colour: 0xf08a5d, speed: 1.1, route: [[-3.6, 8.5], [5.4, 3.4], [9.4, -4.6], [0.4, -6.6], [-5.6, 1.4]], start: 0.4 },
  { colour: 0x5bb36a, speed: 1.4, route: [[-9, 16], [2, 16], [7, 5], [-8, -3]] }, // office worker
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
    const outfit = OUTFITS[i % OUTFITS.length];
    const rig = riggedModel(outfit.model, outfit.colours);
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

  return {
    update(dt) {
      for (const w of walkers) {
        place(w, w.speed * dt);
        w.mixer?.update(dt);
      }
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

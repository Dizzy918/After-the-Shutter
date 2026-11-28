// Background life (round-2 item 17): things that move at the edges of the
// frame so the world feels inhabited. Gulls wheeling over the river (both
// times); in 1926, people passing behind lit windows, a lantern on the barge
// with two bargemen, and lit boats drifting on the far river; today, a river
// clipper crossing. Nothing here is interactable or affects the run.
import * as THREE from 'three';
import { riggedModel } from '../core/models.js';
import { createGestures } from '../npc/gestures.js';
import { BARGE, QUAY } from './layout.js';

/** Gull flight path: position on a wobbly circle at time t. Pure. */
export function gullAt(g, t) {
  const a = g.phase + (t * g.speed) / g.r;
  const wob = Math.sin(t * 0.37 + g.phase) * 0.25;
  return {
    x: g.cx + Math.cos(a) * g.r * (1 + wob * 0.3),
    y: g.y + Math.sin(t * 0.6 + g.phase * 2) * 1.5,
    z: g.cz + Math.sin(a) * g.r * 0.6,
    heading: Math.atan2(-Math.sin(a) * g.dir, Math.cos(a) * 0.6 * g.dir),
    bank: g.dir * 0.35,
  };
}

function gullMesh(colour) {
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.32, 3, 6), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8 }));
  body.rotation.x = Math.PI / 2;
  const wingGeo = new THREE.BufferGeometry();
  // A swept wing: root at x=0, tip at x=0.62, slightly back.
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.1, 0.62, 0, -0.2, 0.62, 0, -0.2, 0.3, 0, 0.06, 0, 0, 0.12], 3));
  wingGeo.computeVertexNormals();
  const wingMat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8, side: THREE.DoubleSide });
  const left = new THREE.Mesh(wingGeo, wingMat);
  const right = new THREE.Mesh(wingGeo, wingMat);
  right.scale.x = -1;
  const g = new THREE.Group();
  g.add(body, left, right);
  return { group: g, left, right };
}

/** A person-shaped silhouette (head and shoulders) for lit windows, painted once. */
function silhouetteTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,1)';
  // Centred in the middle third, transparent margins either side.
  g.beginPath();
  g.ellipse(128, 44, 15, 19, 0, 0, Math.PI * 2); // head
  g.fill();
  g.beginPath();
  g.moveTo(92, 128);
  g.quadraticCurveTo(94, 72, 128, 68);
  g.quadraticCurveTo(162, 72, 164, 128);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/**
 * @param {'past' | 'present'} era
 * @param {THREE.Object3D} parent
 * @param {{ litWindows?: any[] }} [o]
 */
export function createLife(era, parent, o = {}) {
  const updaters = [];
  /** Characters for the breath vapour (1926). */
  const people = [];
  let seed = era === 'past' ? 31 : 57;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- Gulls over the river ---
  const gulls = [];
  for (let i = 0; i < (era === 'past' ? 5 : 7); i++) {
    const m = gullMesh(i % 3 === 2 ? 0xb8bcc0 : 0xe8eaea);
    parent.add(m.group);
    gulls.push({ ...m, cx: -16 + rnd() * 32, cz: -30 - rnd() * 8, r: 7 + rnd() * 8, y: 7 + rnd() * 5, speed: 5 + rnd() * 3, phase: rnd() * 6.28, dir: rnd() < 0.5 ? 1 : -1, flap: rnd() * 6 });
  }
  updaters.push((dt, t) => {
    for (const g of gulls) {
      const p = gullAt(g, t);
      g.group.position.set(p.x, p.y, p.z);
      g.group.rotation.set(0, p.heading, p.bank);
      // Flap in bursts, then glide.
      const flapping = Math.sin(t * 0.5 + g.phase) > -0.2;
      g.flap += dt * (flapping ? 11 : 0);
      const w = flapping ? Math.sin(g.flap) * 0.55 : 0.08;
      g.left.rotation.z = w;
      g.right.rotation.z = -w;
    }
  });

  if (era === 'past') {
    // --- Silhouettes passing behind a few lit windows near the street ---
    const tex = silhouetteTexture();
    const wins = (o.litWindows ?? []).filter((w) => Math.abs(w.x) < 24 && w.z > -12 && w.z < 30 && w.y < 8);
    const chosen = [];
    for (const w of wins) if (chosen.length < 9 && rnd() < 0.5) chosen.push(w);
    for (const w of chosen) {
      const map = tex.clone();
      map.needsUpdate = true;
      map.repeat.set(1.6, 1.3);
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.62, color: 0x000000, depthWrite: false });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w.w * 0.92, w.h * 0.92), mat);
      const out = 0.012;
      if (w.face === 'n') plane.position.set(w.x, w.y, w.z - out), (plane.rotation.y = Math.PI);
      else if (w.face === 's') plane.position.set(w.x, w.y, w.z + out);
      else if (w.face === 'e') plane.position.set(w.x + out, w.y, w.z), (plane.rotation.y = Math.PI / 2);
      else plane.position.set(w.x - out, w.y, w.z), (plane.rotation.y = -Math.PI / 2);
      plane.renderOrder = 1;
      parent.add(plane);
      // offset.x: −1 = off to one side, 0 = centred, +1 = off the other side.
      const s = { map, pos: -1.2, dir: 1, wait: rnd() * 12, speed: 0.12 + rnd() * 0.12, stop: rnd() < 0.5 };
      updaters.push((dt) => {
        if (s.wait > 0) {
          s.wait -= dt;
          return;
        }
        const before = s.pos;
        s.pos += s.dir * s.speed * dt;
        // Sometimes stop by the window for a while.
        if (s.stop && Math.sign(before + 0.05) !== Math.sign(s.pos + 0.05)) {
          s.stop = false;
          s.wait = 3 + rnd() * 6;
        }
        if (Math.abs(s.pos) > 1.25) {
          s.dir = -s.dir;
          s.pos = Math.sign(s.pos) * 1.25;
          s.wait = 6 + rnd() * 14;
          s.stop = rnd() < 0.5;
        }
        s.map.offset.set(-0.3 - s.pos * 0.8, -0.15);
      });
    }

    // --- The barge: a lantern on the cabin, two bargemen ---
    const deckY = QUAY.waterY + 1.05;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb060).multiplyScalar(6) }));
    lantern.position.set(BARGE.maxX - 1.2, deckY + 1.9, (BARGE.minZ + BARGE.maxZ) / 2 + 1.1);
    parent.add(lantern);
    const glow = new THREE.PointLight(0xffa050, 6, 9, 2);
    glow.position.copy(lantern.position);
    parent.add(glow);
    updaters.push((dt, t) => {
      glow.intensity = 6 * (0.9 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 13.1) * 0.04);
    });
    const crew = [
      { x: BARGE.minX + 6, z: BARGE.minZ + 1.2, yaw: 0.4, clip: 'idle', colours: { Shirt: 0x5a5244, Pants: 0x2a2824, Skin: 0xd8a888, Hair: 0x3a2a1a } },
      { x: BARGE.maxX - 2.4, z: BARGE.maxZ - 0.6, yaw: 0.1, clip: 'sit', colours: { Shirt: 0x3c4048, Pants: 0x24221e, Skin: 0xb88a66, Hair: 0x6a6258 } },
    ];
    for (const c of crew) {
      const rig = riggedModel('human', c.colours);
      if (!rig) continue;
      const root = new THREE.Group();
      root.add(rig.object);
      root.position.set(c.x, deckY - (c.clip === 'sit' ? 0.45 : 0), c.z);
      root.rotation.y = c.yaw;
      parent.add(root);
      const clip = rig.clips.find((k) => k.name === c.clip);
      if (clip) {
        const a = rig.mixer.clipAction(clip).play();
        a.time = c.clip === 'sit' ? clip.duration * 0.5 : rnd() * clip.duration;
        if (c.clip === 'sit') a.timeScale = 0;
      }
      const gest = createGestures(rig.object);
      let next = 2 + rnd() * 4;
      updaters.push((dt) => {
        rig.mixer.update(dt);
        next -= dt;
        if (next <= 0) {
          next = 4 + rnd() * 6;
          gest.start(c.clip === 'sit' ? 'drink' : rnd() < 0.5 ? 'drink' : 'hips', 2.5); // a pipe, a stretch
        }
        gest.update(dt, root);
      });
      people.push({ root });
    }

    // --- Lit boats drifting on the far river ---
    for (let i = 0; i < 3; i++) boat(parent, updaters, rnd, { z: -42 - i * 13, speed: (0.5 + rnd() * 0.5) * (i % 2 ? -1 : 1), hull: 0x1a1a1c, cabin: 0x2a2622, lamp: 0xffa850, x: -60 + rnd() * 120, len: 6 + rnd() * 4 });
  } else {
    // --- A river clipper and a small boat crossing ---
    boat(parent, updaters, rnd, { z: -48, speed: 2.4, hull: 0xe8e8e4, cabin: 0x2a4a6a, lamp: null, x: -40, len: 18, wide: 3.6 });
    boat(parent, updaters, rnd, { z: -70, speed: -1.4, hull: 0x2a2e34, cabin: 0xd8d4cc, lamp: null, x: 30, len: 9 });
  }

  let time = 0;
  return {
    people,
    update(dt) {
      time += dt;
      for (const u of updaters) u(dt, time);
    },
  };
}

/** A simple boat drifting along the river (wraps around), optionally with a lit lamp. */
function boat(parent, updaters, rnd, o) {
  const g = new THREE.Group();
  const len = o.len;
  const wide = o.wide ?? 2.2;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, wide), new THREE.MeshStandardMaterial({ color: o.hull, roughness: 0.7 }));
  hull.position.y = 0.2;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(wide / 2, 1.8, 4, 1), hull.material);
  bow.rotation.set(0, Math.PI / 4, -Math.PI / 2);
  bow.scale.set(1, 1, 0.72);
  bow.position.set(len / 2 + 0.85, 0.2, 0);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.45, 1.3, wide * 0.8), new THREE.MeshStandardMaterial({ color: o.cabin, roughness: 0.6 }));
  cabin.position.set(-len * 0.1, 1.3, 0);
  g.add(hull, bow, cabin);
  if (o.lamp) {
    // Lamps shine through the fog (fog: false): pinpricks of light drifting in the murk.
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.lamp).multiplyScalar(4), fog: false }));
    lamp.position.set(len * 0.3, 2.0, 0);
    const win = new THREE.Mesh(new THREE.BoxGeometry(len * 0.3, 0.35, wide * 0.82), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.lamp).multiplyScalar(0.5), fog: false }));
    win.position.set(-len * 0.1, 1.45, 0);
    g.add(lamp, win);
  }
  g.position.set(o.x, QUAY.waterY, o.z);
  if (o.speed < 0) g.rotation.y = Math.PI;
  parent.add(g);
  updaters.push((dt, t) => {
    g.position.x += o.speed * dt;
    if (g.position.x > 90) g.position.x = -90;
    if (g.position.x < -90) g.position.x = 90;
    g.position.y = QUAY.waterY + Math.sin(t * 0.9 + o.z) * 0.06;
    g.rotation.z = Math.sin(t * 0.7 + o.z) * 0.02;
  });
}

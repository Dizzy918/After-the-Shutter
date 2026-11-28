// The 1926 scene: static wharf + dynamic props + characters, with its own
// colliders. reset() restores every run-state to how it starts (CLAUDE.md
// rule 3); later systems add their own resetters with onReset().
import * as THREE from 'three';
import { Colliders } from './colliders.js';
import { buildPast } from './past.js';
import { applyTextures } from './materials.js';
import { skylineStrip } from './skyline.js';
import { addPastSigns } from './signs.js';
import { createWater } from './water.js';
import * as L from './layout.js';
import { createPastLighting } from './lighting.js';
import { buildLampHaze } from './lampHaze.js';
import { bakeStatic } from './bake.js';
import { createVapour } from './vapour.js';
import { createLife } from './life.js';
import { buildCharacterPlaceholders } from '../npc/placeholders.js';

/** @param {{ data: any }} game */
export function createPastWorld(game) {
  const scene = new THREE.Scene();
  scene.name = 'past';
  const colliders = new Colliders();
  const past = buildPast(colliders);
  const scrolling = applyTextures(past.materials, game.assets);
  // Hazy painted skyline across the river (fog can't reach it, so it is tinted towards the fog).
  const strip = skylineStrip(game.assets, 'assets/images/skyline_1926.png', { z: -92, width: 180, aspect: 1024 / 409, y: -3, tint: 0x6a7480, opacity: 0.7 });
  if (strip) past.root.add(strip);
  addPastSigns(past.root, game.assets);
  // Performance: fold every flat-coloured static prop into one vertex-coloured mesh
  // (before the animated extras below are added). Moving things keep their parts.
  {
    const d = past.dynamic;
    const wheels = d.lorry.userData.wheels ?? [];
    for (const w of wheels) bakeStatic(w, { name: 'lorry-wheel:baked' });
    bakeStatic(d.lorry, { keep: new Set(wheels), name: 'lorry:baked' });
    bakeStatic(d.tripod.group, { name: 'photographer_camera:baked' });
    const keep = new Set([d.lorry, d.craneLoad, d.doors.group, d.tripod.group, d.barrel, ...d.smallCrates]);
    bakeStatic(past.root, { keep, name: 'past:baked' });
  }
  // The night river: dark, slow, reflecting the gas lamps and lit windows.
  const water = createWater(past.root, {
    y: L.QUAY.waterY, minX: -120, maxX: 120, minZ: -160, maxZ: L.QUAY.z - 0.6,
    colour: 0x0b161b, sun: 0x8a9aae, sunDir: [-0.45, 0.75, -0.35], distortion: 0.3, waveScale: 2.4,
  });
  past.root.add(buildLampHaze()); // gaslight hanging in the fog under each lamp
  scene.add(past.root);
  const lighting = createPastLighting(scene);
  // Drifting fog banks, chimney smoke and breath (main.js feeds it the people).
  const vapour = createVapour(past.root, { chimneys: past.chimneys, fog: scene.fog });
  // Gulls, people behind lit windows, the barge lantern and bargemen, boats on the river.
  const life = createLife('past', past.root, { litWindows: past.litWindows });
  const npcs = buildCharacterPlaceholders({ data: game.data, colliders });
  scene.add(npcs.root);

  // Snapshot every object that can move during a run, to restore on reset.
  const d = past.dynamic;
  const movable = [
    d.lorry, d.craneLoad, d.doors.left, d.doors.right, d.tripod.group, d.barrel, ...d.smallCrates,
    ...Object.values(npcs.byId),
  ];
  const initial = movable.map((o) => ({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }));
  const initialCircles = colliders.circles.map((c) => ({ c, x: c.x, z: c.z }));

  /** @type {Array<() => void>} */
  const resetters = [];

  return {
    name: 'past',
    scene,
    colliders,
    dynamic: d,
    npcs,
    lighting,
    materials: past.materials,
    /** Animated textures (the river), advanced by main.js. */
    scrolling,
    water,
    vapour,
    life,
    /** Register extra run-state to rebuild at the start of every run. */
    onReset(fn) {
      resetters.push(fn);
    },
    reset() {
      for (const s of initial) {
        s.o.position.copy(s.p);
        s.o.quaternion.copy(s.q);
        s.o.scale.copy(s.s);
        s.o.visible = s.v;
      }
      for (const s of initialCircles) {
        s.c.x = s.x;
        s.c.z = s.z;
      }
      for (const c of colliders.boxes) c.enabled = true;
      for (const c of colliders.circles) c.enabled = true;
      for (const fn of resetters) fn();
    },
    /** Per-frame systems of the past (physics, cast); set up in main.js. */
    update() {},
  };
}

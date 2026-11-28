// The 1926 cast: wraps every character in an Npc, creates the behaviours, and
// owns the small one-off reactions (Kearney, Pemberton, Con, Marlowe, Big Tom…).
// Interaction effects (gameplay/effects.js) call into this object.
import * as THREE from 'three';
import { Npc } from './npc.js';
import { createCrowd } from './behaviours/crowd.js';
import { createPolice } from './behaviours/police.js';
import { createPaperboy } from './behaviours/paperboy.js';
import { createDog } from './behaviours/dog.js';
import { createHorse } from './behaviours/horse.js';
import { createLorry } from './behaviours/lorry.js';
import { createCraneDrop } from './behaviours/crane.js';
import { createSceneProps } from './behaviours/props.js';
import { createParticles } from '../world/particles.js';
import { NAV_HUBS, WAREHOUSE, CAMERA_TRIPOD } from '../world/layout.js';

const _fwd = new THREE.Vector3(0, 0, 1);
import { t } from '../core/text.js';

/** Who says each interaction's bark (ids from data/interactions.json → character ids). */
const BARK_SPEAKERS = {
  gossip: 'landlady', // §14.2: Mrs Doyle's gossip (hints)
  pose_for_photo: 'photographer', turn_camera: 'photographer', take_notes: 'leader',
  give_gin_sergeant: 'sergeant', release_handbrake: 'driver', persuade_driver: 'driver',
  unlock_doors: 'owner', pull_lever: 'crane_op', buy_gin: 'landlady', give_key_gang: 'gang',
  bribe_paperboy: 'paperboy',
};
const CROWD_SPOT_FOR_DRIVER = [6.5, -3.4];

/**
 * @param {any} game needs worlds.past, data, physics, speech, player, flags
 */
const LABEL_RANGE = 5; // metres (director: "only within a few metres")
const GLANCE_RANGE = 6; // metres: NPCs turn their heads to look at the stranger

export function createPastCast(game) {
  const world = game.worlds.past;
  const npcs = {};
  for (const [id, obj] of Object.entries(world.npcs.byId)) npcs[id] = new Npc(id, obj);
  // How each character stands when idle (npc/gestures.js).
  for (const n of Object.values(npcs)) {
    if (n.id.startsWith('constable') || n.id === 'sergeant' || n.id === 'owner') n.restGesture = 'behindBack';
    else if (n.id === 'landlady' || n.id === 'gang') n.restGesture = 'hips';
  }

  /** @type {{ at: number, fn: () => void }[]} */
  let timers = [];
  const cast = {
    time: 0,
    npcs,
    /** Run `fn` after `seconds` of game time (cleared when the past resets). */
    later(seconds, fn) {
      timers.push({ at: cast.time + seconds, fn });
    },
    /** Waypoints from a to b, detouring via an open hub if a building is in the way. */
    pathAround(a, b) {
      if (clear(a, b)) return [b];
      let best = null;
      let bestLen = Infinity;
      for (const h of NAV_HUBS) {
        if (!clear(a, h) || !clear(h, b)) continue;
        const len = Math.hypot(h[0] - a[0], h[1] - a[1]) + Math.hypot(b[0] - h[0], b[1] - h[1]);
        if (len < bestLen) {
          bestLen = len;
          best = [h, b];
        }
      }
      return best ?? [b];
    },
  };
  const ray = new THREE.Vector3();
  const origin = new THREE.Vector3();
  function clear(a, b) {
    origin.set(a[0], 0.6, a[1]);
    ray.set(b[0] - a[0], 0, b[1] - a[1]);
    const len = ray.length();
    if (len < 1e-3) return true;
    ray.divideScalar(len);
    return world.colliders.raycast(origin, ray, len, 'blocksCamera') === Infinity;
  }

  const ctx = {
    game,
    world,
    data: game.data,
    npcs,
    cast,
    physics: game.physics,
    speech: game.speech,
    particles: createParticles(world.scene),
  };
  ctx.crowd = createCrowd(ctx);
  ctx.police = createPolice(ctx);
  ctx.lorry = createLorry(ctx);
  ctx.horse = createHorse(ctx);
  ctx.dog = createDog(ctx);
  ctx.paperboy = createPaperboy(ctx);
  ctx.crane = createCraneDrop(ctx);
  ctx.props = createSceneProps(ctx);
  const behaviours = [ctx.crowd, ctx.police, ctx.lorry, ctx.horse, ctx.dog, ctx.paperboy, ctx.crane, ctx.props];

  let driverJoined = false;
  let notesTaken = false;
  let kearneyT = 3;

  Object.assign(cast, {
    ...ctx,
    /** The NPC object who voices an interaction's line (for 3D audio), or null. */
    speakerOf(interactionId) {
      return npcs[BARK_SPEAKERS[interactionId]]?.object ?? null;
    },
    /** Speak an interaction's bark above the right head (falls back to a toast). */
    bark(interactionId, text) {
      if (!text) return;
      const speaker = npcs[BARK_SPEAKERS[interactionId]];
      if (speaker) {
        ctx.speech.say(speaker.object, text, { loud: interactionId === 'bribe_paperboy' });
        speaker.gesture(speaker.id === 'paperboy' ? 'wave' : Math.random() < 0.5 ? 'talk' : 'explain', 2.6, { left: Math.random() < 0.35 });
      }
      else game.ui.toasts.show(text, 3.5);
    },
    /** #1: strike a pose for Walter. */
    pose() {
      const p = game.player.position;
      game.player.faceTowards?.(CAMERA_TRIPOD.x, CAMERA_TRIPOD.z);
      npcs.photographer?.faceTowards(p.x, p.z);
    },
    /** #3: Kearney stumbles, then improvises — louder; the crowd cheers. */
    takeNotes() {
      notesTaken = true;
      ctx.props.takeNotes();
      npcs.leader?.play('stumble', 1.2, 'gestureBig');
      cast.later(1.6, () => ctx.crowd.cheer(3.5));
      kearneyT = 4;
    },
    /** #7: Pemberton reads the speech, climbs down and joins the strikers. */
    driverJoins() {
      const d = npcs.driver;
      if (!d || driverJoined) return;
      driverJoined = true;
      d.play('read', 1.8);
      cast.later(1.9, () => d.goTo([[d.position.x, -9.6], CROWD_SPOT_FOR_DRIVER], {
        speed: 1.6,
        onArrive: () => { d.faceTowards(-2, -5); d.play('cheer'); },
      }));
    },
    /** #6 side effect: Pemberton jumps clear of the rolling lorry and stands dripping. */
    driverJumpsClear() {
      const d = npcs.driver;
      if (!d || driverJoined) return;
      d.goTo([[d.position.x + 1.6, d.position.z + 1.4]], { speed: 5, anim: 'run', onArrive: () => d.play('drip') });
    },
    /** #12: Con tips his cap and strolls to the warehouse. */
    gangTakesKey() {
      const g = npcs.gang;
      if (!g) return;
      g.play('tipCap', 0.9);
      const doors = [WAREHOUSE.maxX + 0.9, (WAREHOUSE.door.minZ + WAREHOUSE.door.maxZ) / 2];
      cast.later(1, () => g.goTo(cast.pathAround([g.position.x, g.position.z], doors), {
        speed: 1.3,
        onArrive: () => { g.faceTowards(WAREHOUSE.maxX - 2, doors[1]); g.play('lookAround'); },
      }));
    },
    /** #9 side effect: Marlowe panics at the open doors. */
    doorsOpened() {
      ctx.props.openDoors();
      const o = npcs.owner;
      if (o) {
        o.faceTowards(WAREHOUSE.maxX, 1);
        o.play('gestureBig', 3);
      }
    },
    /** #10: Big Tom leans out of the cab and yells; the crate falls. */
    leverPulled() {
      npcs.crane_op?.play('lean', 2.5);
      ctx.crane.drop();
    },
    landladySells() {
      npcs.landlady?.play('gesture', 1.5);
    },
    update(dt) {
      cast.time += dt;
      if (timers.length) {
        const due = timers.filter((x) => x.at <= cast.time);
        timers = timers.filter((x) => x.at > cast.time);
        for (const x of due) x.fn();
      }
      // Kearney speaks; louder once he has lost his notes.
      kearneyT -= dt;
      if (kearneyT <= 0 && npcs.leader) {
        kearneyT = notesTaken ? 4.5 : 7;
        const lines = t.list(notesTaken ? 'ambient.kearneyImprovised' : 'ambient.kearney');
        if (lines.length && !notesTaken) game.audio?.sfx('vo_kearney_speech_1', { minGap: 20, volume: 0.9, at: npcs.leader.object, ref: 8 });
        if (lines.length) {
          ctx.speech.say(npcs.leader.object, lines[Math.floor(Math.random() * lines.length)], { loud: notesTaken, height: 2.6 });
          npcs.leader.gesture(Math.random() < 0.6 ? 'orate' : 'explain', 3.2);
          ctx.crowd.rally(notesTaken ? 7 : 3);
        }
      }
      for (const b of behaviours) b.update(dt);
      // Who looks at the stranger: officers while you're in their view cone, anyone else when you're close.
      const pl = game.player.position;
      const eyes = { x: pl.x, y: 1.6, z: pl.z };
      const watching = new Set();
      const cfg = game.data.interactions.arrest;
      for (const o of ctx.police.officers()) {
        const n = o.npc;
        if (o.canSee() && game.arrest?.inViewCone({ x: n.position.x, z: n.position.z, yaw: n.yaw }, pl, cfg)) watching.add(n);
      }
      for (const n of Object.values(npcs)) {
        const near = Math.hypot(n.position.x - pl.x, n.position.z - pl.z) < GLANCE_RANGE;
        n.lookAt = watching.has(n) || near ? eyes : null;
      }
      for (const n of Object.values(npcs)) n.update(dt);
      // One name at a time, like noticing someone: only the nearest character
      // close by and in front of the camera, faded in and out.
      const p = game.player.position;
      game.camera?.getWorldDirection?.(_fwd);
      let pick = null;
      let best = LABEL_RANGE;
      for (const n of Object.values(npcs)) {
        const dx = n.position.x - p.x;
        const dz = n.position.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d < best && (d < 1.2 || (dx * _fwd.x + dz * _fwd.z) / (d || 1) > 0.55)) {
          best = d;
          pick = n;
        }
      }
      for (const n of Object.values(npcs)) {
        const label = n.label ?? (n.label = n.object.children.find((c) => c.userData.isLabel) ?? false);
        if (!label) continue;
        const m = label.material;
        m.opacity += ((n === pick ? 1 : 0) - m.opacity) * Math.min(1, dt * 6);
        label.visible = m.opacity > 0.02;
      }
      ctx.particles.update(dt);
    },
    reset() {
      timers = [];
      cast.time = 0;
      driverJoined = false;
      notesTaken = false;
      kearneyT = 3;
      ctx.particles.clear();
      for (const n of Object.values(npcs)) n.reset();
      npcs.leader?.play('gesture');
      for (const b of behaviours) b.reset();
    },
  });
  game.worldItems.onLand((itemId, at) => ctx.dog.ballLanded(itemId, at));
  return cast;
}

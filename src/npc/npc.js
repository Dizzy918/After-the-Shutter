// NPC base: follows waypoint paths, turns to face where it goes, keeps its
// collider in sync, and plays a named animation. With grey-box placeholders the
// animations are procedural transforms of the inner body group; Phase 6 maps
// the same names onto AnimationMixer clips of the real models.
import * as THREE from 'three';
import { CLIP_FOR } from '../core/models.js';
import { createHeadLook } from './headLook.js';
import { createGestures, GESTURE_FOR_ANIM } from './gestures.js';

/** Animations the model's clips fully cover (no procedural body motion on top). */
const CLIP_ONLY = new Set(['idle', 'walk', 'run', 'gallop', 'cheer', 'bark', 'rear', 'sleep', 'lookAround', 'gesture', 'read', 'tipCap', 'drip', 'pose']);
const FADE = 0.25;

const TURN = 8; // 1/s

/**
 * Animation names: idle, walk, run, cheer, jig, sway, drink, gesture, gestureBig,
 * stumble, rear, knocked, sleep, bark, drip, tipCap, lookAround, pose, lean, read.
 */
export class Npc {
  /**
   * @param {string} id
   * @param {THREE.Object3D} object root (position + facing)
   * @param {{ speed?: number }} [opts]
   */
  constructor(id, object, opts = {}) {
    this.id = id;
    this.object = object;
    /** @type {THREE.Object3D} */
    this.body = object.userData.body ?? object;
    this.collider = object.userData.collider ?? null;
    this.baseSpeed = opts.speed ?? 1.4;
    /** Rigged model (Phase 6), if its file loaded. */
    this.rig = object.userData.rig ?? null;
    /** @type {Map<string, THREE.AnimationAction>} */
    this.actions = new Map();
    this.clipNow = null;
    /** Where the head looks (world point) — set by the cast each frame, null = ahead. */
    this.lookAt = null;
    this.head = this.rig ? createHeadLook(this.rig.object) : null;
    /** Arm/head gestures on top of the clips (npc/gestures.js). */
    this.gestures = this.rig ? createGestures(this.rig.object) : null;
    /** A gesture held while standing still (e.g. an officer's hands behind the back). */
    this.restGesture = null;
    this.reset();
  }

  reset() {
    /** @type {THREE.Vector2[]} */
    this.path = [];
    this.loop = false;
    this.speed = this.baseSpeed;
    this.pause = 0;
    this.pauseAtWaypoints = 0;
    this.onArrive = null;
    this.anim = 'idle';
    this.moveAnim = 'walk';
    this.animT = Math.random() * 10;
    this.targetYaw = null;
    this.busy = 0;
    this.gestures?.stop();
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.scale.set(1, 1, 1);
    if (this.collider && this.collider.kind === 'circle') this.collider.enabled = true;
  }

  get position() {
    return this.object.position;
  }

  get yaw() {
    return this.object.rotation.y;
  }

  /**
   * Walk/run along waypoints [[x, z], …].
   * @param {number[][]} points
   * @param {{ speed?: number, loop?: boolean, anim?: string, pauseAtWaypoints?: number, onArrive?: () => void }} [opts]
   */
  goTo(points, opts = {}) {
    this.path = points.map(([x, z]) => new THREE.Vector2(x, z));
    this.loop = !!opts.loop;
    this.speed = opts.speed ?? this.baseSpeed;
    this.moveAnim = opts.anim ?? (this.speed > 2.6 ? 'run' : 'walk');
    this.pauseAtWaypoints = opts.pauseAtWaypoints ?? 0;
    this.onArrive = opts.onArrive ?? null;
    this.pause = 0;
  }

  stop() {
    this.path = [];
    this.onArrive = null;
  }

  get moving() {
    return this.path.length > 0;
  }

  /** Turn (smoothly) to look at a point. */
  faceTowards(x, z) {
    this.targetYaw = Math.atan2(x - this.object.position.x, z - this.object.position.z);
  }

  /**
   * Gesture with the arms/head for a while (talking, pointing…), on top of the current clip.
   * @param {string} name key of GESTURES in npc/gestures.js
   */
  gesture(name, seconds = 2.5, o = {}) {
    this.gestures?.start(name, seconds, o);
  }

  /** Play an animation; `seconds` > 0 returns to `then` afterwards. */
  play(anim, seconds = 0, then = 'idle') {
    this.anim = anim;
    this.animT = 0;
    this.busy = seconds;
    this.after = then;
  }

  update(dt) {
    this.animT += dt;
    if (this.busy > 0) {
      this.busy -= dt;
      if (this.busy <= 0) this.anim = this.after ?? 'idle';
    }
    this.move(dt);
    this.turn(dt);
    if (this.collider && this.collider.kind === 'circle') {
      this.collider.x = this.object.position.x;
      this.collider.z = this.object.position.z;
    }
    this.animate(dt);
  }

  /** Cross-fade the model to the clip for `anim` (falls back to idle). */
  playClip(anim) {
    const names = CLIP_FOR[anim] ?? ['idle'];
    const clip = names.map((n) => this.rig.clips.find((c) => c.name === n)).find(Boolean)
      ?? this.rig.clips.find((c) => c.name === 'idle');
    if (!clip || clip.name === this.clipNow) return;
    let action = this.actions.get(clip.name);
    if (!action) {
      action = this.rig.mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    }
    const prev = this.clipNow ? this.actions.get(this.clipNow) : null;
    action.reset();
    action.setLoop(anim === 'rear' ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = true;
    // Small random offset so a group never moves in lockstep.
    action.time = anim === 'rear' ? 0 : Math.random() * clip.duration;
    action.play();
    if (prev) action.crossFadeFrom(prev, FADE, false);
    this.clipNow = clip.name;
  }

  move(dt) {
    if (!this.path.length) return;
    if (this.pause > 0) {
      this.pause -= dt;
      return;
    }
    const p = this.object.position;
    let step = this.speed * dt;
    while (step > 0 && this.path.length) {
      const target = this.path[0];
      const dx = target.x - p.x;
      const dz = target.y - p.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) this.targetYaw = Math.atan2(dx, dz);
      if (d <= step) {
        p.x = target.x;
        p.z = target.y;
        step -= d;
        const reached = this.path.shift();
        if (this.loop) this.path.push(reached);
        if (this.pauseAtWaypoints) {
          this.pause = this.pauseAtWaypoints;
          break;
        }
      } else {
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        step = 0;
      }
    }
    if (!this.path.length) {
      const cb = this.onArrive;
      this.onArrive = null;
      cb?.();
    }
  }

  turn(dt) {
    if (this.targetYaw === null) return;
    let diff = this.targetYaw - this.object.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.object.rotation.y += diff * (1 - Math.exp(-TURN * dt));
    if (Math.abs(diff) < 0.01) this.targetYaw = null;
  }

  /** Procedural placeholder animation of the inner body (absolute each frame). */
  animate(dt = 0) {
    const b = this.body;
    const t = this.animT;
    const moving = this.path.length > 0 && this.pause <= 0;
    const anim = moving && (this.anim === 'idle' || this.anim === 'lookAround') ? this.moveAnim : this.anim;
    if (this.rig) {
      this.playClip(anim);
      this.rig.mixer.update(dt);
      if (this.gestures) {
        const g = GESTURE_FOR_ANIM[anim] ?? (anim === 'idle' && !moving && this.restGesture && !this.gestures.busyExcept(this.restGesture) ? this.restGesture : null);
        if (g) this.gestures.start(g, 0.25);
        this.gestures.update(dt, this.object);
      }
      this.head?.update(dt, this.lookAt, this.object);
      if (CLIP_ONLY.has(anim) && anim !== 'lookAround' && anim !== 'tipCap') {
        b.position.set(0, 0, 0);
        b.rotation.set(0, 0, 0);
        b.scale.set(1, 1, 1);
        return;
      }
    }
    let y = 0, rx = 0, ry = 0, rz = 0, sy = 1;
    switch (anim) {
      case 'walk': y = Math.abs(Math.sin(t * 8)) * 0.05; rz = Math.sin(t * 8) * 0.03; break;
      case 'run': y = Math.abs(Math.sin(t * 12)) * 0.12; rx = 0.18; break;
      case 'gallop': y = Math.abs(Math.sin(t * 9)) * 0.25; rx = Math.sin(t * 9) * 0.08; break;
      case 'cheer': y = Math.abs(Math.sin(t * 9 + this.animT)) * 0.22; break;
      case 'jig': y = Math.abs(Math.sin(t * 10)) * 0.25; ry = Math.sin(t * 5) * 0.8; rz = Math.sin(t * 10) * 0.12; break;
      case 'sway': rz = Math.sin(t * 2.2) * 0.16; ry = Math.sin(t * 1.1) * 0.2; break;
      case 'drink': rx = -0.35; break;
      case 'gesture': rz = Math.sin(t * 3) * 0.05; y = Math.abs(Math.sin(t * 3)) * 0.03; break;
      case 'gestureBig': rz = Math.sin(t * 5) * 0.12; y = Math.abs(Math.sin(t * 5)) * 0.08; ry = Math.sin(t * 2.5) * 0.3; break;
      case 'stumble': rx = 0.4 * Math.max(0, 1 - t); rz = Math.sin(t * 14) * 0.08 * Math.max(0, 1 - t); break;
      case 'rear': rx = -0.55 * Math.sin(Math.min(1, t / 1.2) * Math.PI); y = 0.3 * Math.sin(Math.min(1, t / 1.2) * Math.PI); break;
      case 'knocked': rz = Math.min(1, t * 4) * 1.35; y = -0.25 * Math.min(1, t * 4); break;
      case 'sleep': sy = 0.75; y = Math.sin(t * 1.5) * 0.01; break;
      case 'bark': y = Math.abs(Math.sin(t * 14)) * 0.12; rx = -0.15; break;
      case 'drip': rz = Math.sin(t * 40) * 0.025; break;
      case 'tipCap': rx = 0.25 * Math.sin(Math.min(1, t / 0.8) * Math.PI); break;
      case 'lookAround': ry = Math.sin(t * 1.3) * 0.7; break;
      case 'pose': y = 0.1 * Math.sin(Math.min(1, t / 0.4) * Math.PI); rz = 0.12; break;
      case 'lean': rx = 0.3; break;
      case 'read': rx = 0.2; break;
      default: y = Math.sin(t * 1.6) * 0.008; // idle breathing
    }
    b.position.set(0, y, 0);
    b.rotation.set(rx, ry, rz);
    b.scale.set(1, sy, 1);
  }
}

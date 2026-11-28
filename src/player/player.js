// The traveller: grey-box body, WASD movement relative to the camera,
// sprint, smooth turning, collision that slides along walls.
// (Item slot and coin arrive in Phase 3.)
import * as THREE from 'three';
import { PLAYER } from '../world/layout.js';
import { riggedModel } from '../core/models.js';
import { createGestures } from '../npc/gestures.js';
import { createHeadLook } from '../npc/headLook.js';

const ACCEL = 11; // how fast velocity reaches the target (1/s)
const BRAKE = 9; // a little slower to stop than to start: there's weight behind it
const LEAN_TURN = 0.05; // roll into turns per (rad/s × m/s)
const LEAN_ACCEL = 0.018; // pitch forward per m/s² of acceleration
const MAX_LEAN = 0.16;
const TURN = 12; // how fast the body turns to face movement (1/s)
const MAX_STEP = 0.15; // collision sub-step length (m)

/**
 * @param {{ data: any, colliders: import('../world/colliders.js').Colliders, input: ReturnType<typeof import('../core/input.js').createInput> }} game
 */
export function createPlayer(game) {
  const spawn = game.data.characters.characters.find((c) => c.id === 'traveller');
  const object = buildBody();
  const position = object.position;
  const velocity = new THREE.Vector3();
  let facing = 0;
  /** When > 0 the player cannot move (interaction actions). */
  let lockTime = 0;

  function reset() {
    position.set(spawn.spawn[0], 0, spawn.spawn[2]);
    facing = Math.atan2(spawn.facing[0], spawn.facing[2]);
    object.rotation.y = facing;
    velocity.set(0, 0, 0);
    lockTime = 0;
  }
  reset();

  const tmp = { x: 0, z: 0 };
  /** @type {number | null} facing to turn to while standing (interactions) */
  let wantFacing = null;

  /**
   * @param {number} dt
   * @param {number} cameraYaw camera yaw (radians); forward = (-sin, 0, -cos)
   */
  function update(dt, cameraYaw) {
    const input = game.input;
    let mx = 0;
    let mz = 0;
    if (lockTime > 0) {
      lockTime -= dt;
    } else {
      const f = (input.isDown('KeyW') ? 1 : 0) - (input.isDown('KeyS') ? 1 : 0);
      const r = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      // forward = (-sin, -cos), right = (cos, -sin)
      mx = -sin * f + cos * r;
      mz = -cos * f - sin * r;
      const len = Math.hypot(mx, mz);
      if (len > 1e-6) {
        mx /= len;
        mz /= len;
      }
    }
    const sprint = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
    let speed = sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    // Turning round: slow down while the body comes about instead of sliding sideways.
    if (mx !== 0 || mz !== 0) speed *= turnSlowdown(wrapAngle(Math.atan2(mx, mz) - facing));
    const k = 1 - Math.exp(-(mx !== 0 || mz !== 0 ? ACCEL : BRAKE) * dt);
    const vx0 = velocity.x;
    const vz0 = velocity.z;
    velocity.x += (mx * speed - velocity.x) * k;
    velocity.z += (mz * speed - velocity.z) * k;
    // Forward acceleration (m/s²) along the facing, for the body lean.
    const accel = dt > 0 ? ((velocity.x - vx0) * Math.sin(facing) + (velocity.z - vz0) * Math.cos(facing)) / dt : 0;

    // Move in small sub-steps so fast movement never tunnels through thin colliders.
    const dist = Math.hypot(velocity.x, velocity.z) * dt;
    const steps = Math.max(1, Math.ceil(dist / MAX_STEP));
    for (let i = 0; i < steps; i++) {
      tmp.x = position.x + (velocity.x * dt) / steps;
      tmp.z = position.z + (velocity.z * dt) / steps;
      game.colliders.resolveCircle(tmp, PLAYER.radius);
      position.x = tmp.x;
      position.z = tmp.z;
    }

    const facing0 = facing;
    if (mx !== 0 || mz !== 0) {
      wantFacing = null;
      const target = Math.atan2(mx, mz);
      facing += wrapAngle(target - facing) * (1 - Math.exp(-TURN * dt));
      object.rotation.y = facing;
    } else if (wantFacing !== null) {
      // Turning to face what we're using (interactions).
      const d = wrapAngle(wantFacing - facing);
      facing += d * (1 - Math.exp(-TURN * 1.5 * dt));
      object.rotation.y = facing;
      if (Math.abs(d) < 0.01) wantFacing = null;
    }
    lean(dt, dt > 0 ? wrapAngle(facing - facing0) / dt : 0, accel);
    animateBody(dt);
    footsteps(dt);
  }

  /** Roll into turns and pitch with acceleration (on the model, not the root). */
  const tilt = { x: 0, z: 0 };
  function lean(dt, turnRate, accel) {
    const body = object.userData.rig?.object;
    if (!body) return;
    const v = Math.hypot(velocity.x, velocity.z);
    const clamp = (a) => Math.max(-MAX_LEAN, Math.min(MAX_LEAN, a));
    const wantZ = clamp(-turnRate * v * LEAN_TURN);
    const wantX = clamp(accel * LEAN_ACCEL + (v > PLAYER.walkSpeed + 0.8 ? 0.06 : 0));
    const k = 1 - Math.exp(-8 * dt);
    tilt.z += (wantZ - tilt.z) * k;
    tilt.x += (wantX - tilt.x) * k;
    body.rotation.x = tilt.x;
    body.rotation.z = tilt.z;
  }

  /** Footsteps: one per stride, on cobbles in 1926 and paving today. */
  let stride = 0;
  function footsteps(dt) {
    const v = Math.hypot(velocity.x, velocity.z);
    if (v < 0.6) {
      stride = 0.45;
      return;
    }
    stride += v * dt;
    const len = v > PLAYER.walkSpeed + 0.8 ? 1.5 : 1.0;
    if (stride >= len) {
      stride = 0;
      game.audio?.sfx(game.world?.name === 'past' ? 'footstep_cobble' : 'footstep_paving', { volume: 0.35, rate: 0.92 + Math.random() * 0.16 });
    }
  }

  /** Rigged model: idle / walk / run by speed (no-op for the placeholder). */
  const rig = object.userData.rig;
  const gestures = rig ? createGestures(rig.object) : null;
  /** Timed follow-up gestures (the throw's release after the wind-up). */
  let actQueue = [];
  let clipNow = null;
  function animateBody(dt) {
    if (!rig) return;
    const v = Math.hypot(velocity.x, velocity.z);
    const name = v < 0.4 ? 'idle' : v < PLAYER.walkSpeed + 0.8 ? 'walk' : 'run';
    if (name !== clipNow) {
      const clip = rig.clips.find((c) => c.name === name);
      if (clip) {
        const next = rig.mixer.clipAction(clip);
        next.reset().play();
        if (clipNow) next.crossFadeFrom(rig.mixer.clipAction(rig.clips.find((c) => c.name === clipNow)), 0.2, false);
        clipNow = name;
      }
    }
    // Match the stride to the speed.
    if (clipNow === 'walk') rig.mixer.clipAction(rig.clips.find((c) => c.name === 'walk')).timeScale = Math.max(0.6, v / 3.2);
    if (clipNow === 'run') rig.mixer.clipAction(rig.clips.find((c) => c.name === 'run')).timeScale = Math.max(0.7, v / 5.6);
    rig.mixer.update(dt);
    for (const a of actQueue) a.at -= dt;
    for (const a of actQueue.filter((x) => x.at <= 0)) gestures.start(a.name, a.seconds);
    actQueue = actQueue.filter((x) => x.at > 0);
    gestures.update(dt, object);
    head?.update(dt, lookTarget, object);
  }
  const head = rig ? createHeadLook(rig.object) : null;
  /** What the traveller looks at (the thing they could use), or null. */
  let lookTarget = null;

  return {
    object,
    position,
    velocity,
    get facing() {
      return facing;
    },
    get speed() {
      return Math.hypot(velocity.x, velocity.z);
    },
    /** True while an interaction action has the player frozen. */
    get locked() {
      return lockTime > 0;
    },
    /** Freeze movement for `seconds` (used by ~1 s interaction actions). */
    lock(seconds) {
      lockTime = Math.max(lockTime, seconds);
    },
    /** Spawn facing in the past, as [x, z]. */
    spawnFacing: [spawn.facing[0], spawn.facing[2]],
    /** Put the player somewhere, facing a direction, at rest. */
    teleport(x, z, dirX, dirZ) {
      position.set(x, 0, z);
      facing = Math.atan2(dirX, dirZ);
      object.rotation.y = facing;
      velocity.set(0, 0, 0);
      lockTime = 0;
      gestures?.stop();
      actQueue = [];
      wantFacing = null;
    },
    /**
     * Act out an action with the arms/body (npc/gestures.js): give, reach, pull,
     * pickpocket, pickup, putDown, throw, whistle, proud.
     */
    act(name, seconds = 0.8) {
      if (!gestures) return;
      if (name === 'throw') {
        gestures.start('windup', 0.22);
        actQueue.push({ at: 0.2, name: 'release', seconds: 0.35 });
        return;
      }
      gestures.start(name, seconds);
    },
    /** Look at a world point ({x, y, z}) with the head, or null for straight ahead. */
    lookAt(p) {
      lookTarget = p;
    },
    /** Turn smoothly to face a point (when using something). */
    turnTowards(x, z) {
      if (Math.hypot(x - position.x, z - position.z) > 0.2) wantFacing = Math.atan2(x - position.x, z - position.z);
    },
    /** Turn on the spot to face a point (poses, cutaways). */
    faceTowards(x, z) {
      facing = Math.atan2(x - position.x, z - position.z);
      object.rotation.y = facing;
    },
    /** Back to the 1926 spawn in the alley. */
    reset,
    update,
  };
}

/**
 * Speed factor while the body turns towards the move direction: full speed
 * within ~45°, down to 40% when reversing. Pure, for tests.
 * @param {number} diff angle between facing and move direction (radians)
 */
export function turnSlowdown(diff) {
  const a = Math.abs(diff);
  if (a < Math.PI / 4) return 1;
  return 1 - 0.6 * Math.min(1, (a - Math.PI / 4) / (Math.PI * 0.75));
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Placeholder traveller: long dark coat, brass goggles on the forehead, satchel. Forward = +Z. */
function buildBody() {
  const g = new THREE.Group();
  g.name = 'traveller';
  const r = 0.3;
  const coat = new THREE.Mesh(
    new THREE.CapsuleGeometry(r, PLAYER.height - r * 2, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.75 }),
  );
  coat.position.y = PLAYER.height / 2;
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), new THREE.MeshStandardMaterial({ color: 0xd8c0a0 }));
  face.position.set(0, PLAYER.height - 0.28, r - 0.02);
  const goggles = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.08, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 0.8, roughness: 0.3, emissive: 0x3a2508 }),
  );
  goggles.position.set(0, PLAYER.height - 0.13, r - 0.03);
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.36), new THREE.MeshStandardMaterial({ color: 0x5a3a20 }));
  satchel.position.set(r + 0.02, 0.85, 0);
  for (const m of [coat, face, goggles, satchel]) m.castShadow = true;
  const rig = riggedModel('human', { Shirt: 0x23262d, Pants: 0x1c1d22, Hair: 0x4a3020 });
  if (!rig) {
    g.add(coat, face, goggles, satchel);
    return g;
  }
  // Real model: dark coat (its shirt + a flared skirt), goggles on the forehead, satchel at the hip.
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.29, 0.62, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.75, side: THREE.DoubleSide }),
  );
  skirt.position.y = 0.72;
  goggles.scale.set(0.62, 0.8, 0.8);
  goggles.position.set(0, 1.66, 0.09);
  satchel.position.set(0.24, 0.9, 0);
  for (const m of [skirt, goggles, satchel]) m.castShadow = true;
  rig.object.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.add(rig.object, skirt, goggles, satchel);
  // Goggles ride on the head; coat skirt and satchel on the hips, so they
  // follow head turns, bows and leans (attached in the idle pose).
  const idle = rig.clips.find((c) => c.name === 'idle');
  if (idle) {
    rig.mixer.clipAction(idle).play();
    rig.mixer.update(0);
  }
  g.updateMatrixWorld(true);
  rig.object.getObjectByName('Head')?.attach(goggles);
  const hips = rig.object.getObjectByName('Hips');
  if (hips) hips.attach(skirt), hips.attach(satchel);
  rig.mixer.stopAllAction();
  g.userData.rig = rig;
  return g;
}

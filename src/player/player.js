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
    coatSwing(dt, v, turnRate, accel);
  }

  /**
   * The coat skirt as a damped pendulum: it trails back with speed, lags
   * acceleration, swings out in turns, flutters a little when running and
   * flares as the legs stride.
   */
  const swing = { x: 0, z: 0, vx: 0, vz: 0, t: 0 };
  function coatSwing(dt, v, turnRate, accel) {
    const pivot = object.userData.coatPivot;
    if (!pivot || dt <= 0) return;
    swing.t += dt;
    const wantX = -Math.min(0.42, v * 0.055) - accel * 0.012 + Math.sin(swing.t * 11) * 0.015 * Math.min(1, v / 4);
    const wantZ = Math.max(-0.3, Math.min(0.3, turnRate * v * 0.05));
    // Spring towards the target, with damping (a coat has weight).
    swing.vx += ((wantX - swing.x) * 60 - swing.vx * 9) * dt;
    swing.vz += ((wantZ - swing.z) * 60 - swing.vz * 9) * dt;
    swing.x += swing.vx * dt;
    swing.z += swing.vz * dt;
    pivot.rotation.set(swing.x, 0, swing.z);
    const flare = 1 + Math.min(0.14, v * 0.02);
    object.userData.coatSkirt.scale.set(flare, 1, flare);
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
  // Real model: a long dark overcoat — the model's shirt is the coat's body;
  // a flared skirt open at the front hangs from a pivot at the waist (it swings
  // with movement, see coatSwing), a turned-up collar, lapels and buttons ride
  // on the torso; goggles on the forehead, satchel at the hip.
  const wool = new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.92, side: THREE.DoubleSide });
  const profile = [
    new THREE.Vector2(0.165, 0), new THREE.Vector2(0.19, -0.12), new THREE.Vector2(0.22, -0.3),
    new THREE.Vector2(0.255, -0.5), new THREE.Vector2(0.29, -0.66), new THREE.Vector2(0.3, -0.68),
  ];
  // Open at the front (phi = 0 faces +Z): the panels part below the waist.
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(profile, 20, 0.2, Math.PI * 2 - 0.4), wool);
  const pivot = new THREE.Group();
  pivot.name = 'coatPivot';
  pivot.position.y = 0.98;
  // attach() gives the pivot whatever local rotation keeps it upright on the hip
  // bone; the swing goes on an inner group whose axes match the body's.
  const swingGroup = new THREE.Group();
  swingGroup.add(skirt);
  pivot.add(swingGroup);
  // Collar, lapels and buttons (torso).
  const collar = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.105, 0), new THREE.Vector2(0.12, 0.06), new THREE.Vector2(0.135, 0.11)], 16, 0.5, Math.PI * 2 - 1.0), wool);
  collar.position.set(0, 1.43, -0.01);
  const lapelMat = new THREE.MeshStandardMaterial({ color: 0x1e2127, roughness: 0.85 });
  const lapels = [-1, 1].map((side) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.012), lapelMat);
    l.position.set(side * 0.055, 1.3, 0.125);
    l.rotation.set(-0.12, 0, side * 0.32);
    return l;
  });
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0x3a3024, metalness: 0.4, roughness: 0.5 });
  const buttons = [1.17, 1.07, 0.97].map((y) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), buttonMat);
    b.position.set(0.03, y, 0.128);
    return b;
  });
  // Real goggles pushed up on the forehead: two brass-rimmed round lenses of
  // smoked glass, a bridge, and a leather strap round the head.
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.85, roughness: 0.32 });
  const smoked = new THREE.MeshStandardMaterial({ color: 0x2a2014, metalness: 0.5, roughness: 0.06 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x3a2616, roughness: 0.75 });
  const gog = new THREE.Group();
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.04, 18), brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(side * 0.05, 0, 0.012);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.042, 18), smoked);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(side * 0.05, 0, 0.014);
    gog.add(rim, lens);
  }
  gog.add(new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.014), brass));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.009, 6, 28), leather);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1, 1.12, 1);
  band.position.set(0, -0.005, -0.09);
  gog.add(band);
  gog.rotation.x = -0.35; // tipped up onto the forehead
  gog.position.set(0, 1.675, 0.125);
  gog.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  goggles.geometry.dispose();
  goggles.visible = false;
  satchel.position.set(0.23, 0.92, 0.02);
  satchel.scale.set(0.9, 0.78, 0.8);
  // Satchel strap across the chest, left shoulder to right hip.
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.78, 0.012), new THREE.MeshStandardMaterial({ color: 0x4a301a, roughness: 0.7 }));
  strap.position.set(0.04, 1.22, 0.13);
  strap.rotation.set(-0.1, 0, 0.62);
  lapels.push(strap); // rides on the torso with the lapels
  for (const m of [skirt, satchel, collar, ...lapels]) m.castShadow = true;
  rig.object.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.add(rig.object, pivot, gog, satchel, collar, ...lapels, ...buttons);
  // Attach in the idle pose so they follow head turns, bows and leans.
  const idle = rig.clips.find((c) => c.name === 'idle');
  if (idle) {
    rig.mixer.clipAction(idle).play();
    rig.mixer.update(0);
  }
  g.updateMatrixWorld(true);
  const head = rig.object.getObjectByName('Head');
  if (head) {
    head.attach(gog);
    // Placed for the original head size: pull in with the refined, smaller head.
    const k = rig.object.userData.headShrink ?? 1;
    gog.position.multiplyScalar(k);
    gog.scale.multiplyScalar(k);
  }
  const hips = rig.object.getObjectByName('Hips');
  if (hips) hips.attach(pivot), hips.attach(satchel);
  const torso = rig.object.getObjectByName('Torso');
  if (torso) for (const m of [collar, ...lapels, ...buttons]) torso.attach(m);
  rig.mixer.stopAllAction();
  g.userData.coatPivot = swingGroup;
  g.userData.coatSkirt = skirt;
  g.userData.rig = rig;
  return g;
}

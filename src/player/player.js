// The traveller: grey-box body, WASD movement relative to the camera,
// sprint, smooth turning, collision that slides along walls.
// (Item slot and coin arrive in Phase 3.)
import * as THREE from 'three';
import { PLAYER } from '../world/layout.js';

const ACCEL = 14; // how fast velocity reaches the target (1/s)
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
    const speed = sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    const k = 1 - Math.exp(-ACCEL * dt);
    velocity.x += (mx * speed - velocity.x) * k;
    velocity.z += (mz * speed - velocity.z) * k;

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

    if (mx !== 0 || mz !== 0) {
      const target = Math.atan2(mx, mz);
      facing += wrapAngle(target - facing) * (1 - Math.exp(-TURN * dt));
      object.rotation.y = facing;
    }
  }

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
  g.add(coat, face, goggles, satchel);
  return g;
}

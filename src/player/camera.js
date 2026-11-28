// Third-person follow camera: orbit with the mouse (pointer lock), behind and
// above the right shoulder, smooth follow, pulls in when a wall blocks the view.
import * as THREE from 'three';

const DISTANCE = 4;
const HEAD_HEIGHT = 1.6;
const SHOULDER = 0.55; // offset to the right
const PITCH_MIN = -0.35;
const PITCH_MAX = 1.15;
const FOLLOW = 14; // pivot smoothing (1/s)
const EASE_OUT = 4; // how fast the camera moves back out after a wall (1/s)
const WALL_MARGIN = 0.25;
const MIN_DIST = 0.2;
const MIN_HEIGHT = 0.3;
// Feel: a hand-held camera rather than a rail.
const BASE_FOV = 60;
const SPRINT_FOV = 67;
const BOB = 0.035; // metres of vertical bob at walking speed
const SWAY = 0.012; // idle breathing drift (radians)
const ROLL = 0.035; // lean into turns (radians at full turn speed)

/**
 * @param {{ camera: THREE.PerspectiveCamera, input: any, colliders: import('../world/colliders.js').Colliders, settings?: { sensitivity?: number, invertY?: boolean } }} game
 */
export function createFollowCamera(game) {
  const { camera } = game;
  camera.rotation.order = 'YXZ';
  let yaw = 0;
  let pitch = 0.28;
  let dist = DISTANCE;
  const pivot = new THREE.Vector3();
  const head = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const dir = new THREE.Vector3();
  let turnRate = 0;
  let stride = 0;
  let time = 0;
  let fov = BASE_FOV;
  /** Extra degrees of field of view (the time-travel pull). */
  let fovKick = 0;
  let roll = 0;
  /** A "look at this!" moment (§ butterfly-effect beats): the view eases to a point and back. */
  let beat = null;

  /** Smooth 0→1→0 envelope over a beat's life. */
  function beatWeight(b) {
    const ease = (x) => x * x * (3 - 2 * x);
    const inT = Math.min(1, b.t / 0.45);
    const outT = Math.min(1, (b.len - b.t) / 0.6);
    return ease(Math.max(0, Math.min(inT, outT)));
  }

  /** Mouse look; call before the player moves so movement uses this frame's yaw. */
  function look() {
    const { dx, dy } = game.input.consumeMouse();
    const sens = game.settings?.sensitivity ?? 0.0022;
    const inv = game.settings?.invertY ? -1 : 1;
    yaw -= dx * sens;
    turnRate += (-dx * sens - turnRate) * 0.25;
    pitch = THREE.MathUtils.clamp(pitch + dy * sens * inv, PITCH_MIN, PITCH_MAX);
  }

  /**
   * @param {number} dt
   * @param {THREE.Vector3} target player position (feet)
   * @param {boolean} [snap] jump straight there (spawn/teleport)
   */
  function follow(dt, target, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-FOLLOW * dt);
    // During a beat the whole camera orbits round the player to frame the event.
    let viewYaw = yaw;
    let viewPitch = pitch;
    if (beat) {
      beat.t += dt;
      if (beat.t >= beat.len) beat = null;
      else {
        const w = beatWeight(beat);
        const dx = beat.x - target.x;
        const dz = beat.z - target.z;
        const tYaw = Math.atan2(-dx, -dz);
        const tPitch = THREE.MathUtils.clamp(-Math.atan2(beat.y - (target.y + HEAD_HEIGHT), Math.hypot(dx, dz)) + 0.12, PITCH_MIN, PITCH_MAX);
        let dy = tYaw - yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        viewYaw = yaw + dy * w;
        viewPitch = pitch + (tPitch - pitch) * w;
      }
    }
    const sin = Math.sin(viewYaw);
    const cos = Math.cos(viewYaw);
    // Shoulder pivot: right of the head. right = (cos, 0, -sin)
    head.set(target.x, target.y + HEAD_HEIGHT, target.z);
    desired.set(head.x + cos * SHOULDER, head.y, head.z - sin * SHOULDER);
    pivot.lerp(desired, k);
    if (snap) pivot.copy(desired);

    // Look direction (yaw, pitch) and the ideal camera spot behind the pivot.
    const cp = Math.cos(viewPitch);
    dir.set(-sin * cp, -Math.sin(viewPitch), -cos * cp);
    desired.copy(pivot).addScaledVector(dir, -DISTANCE);
    if (desired.y < MIN_HEIGHT) desired.y = MIN_HEIGHT;

    // Pull in when a wall is between the head and the camera.
    const ray = desired.clone().sub(head);
    const rayLen = ray.length();
    ray.divideScalar(rayLen);
    const hit = game.colliders.raycast(head, ray, rayLen + WALL_MARGIN, 'blocksCamera');
    const allowed = hit === Infinity ? DISTANCE : Math.max(MIN_DIST, ((hit - WALL_MARGIN) / rayLen) * DISTANCE);
    if (allowed < dist || snap) dist = allowed;
    else dist += (allowed - dist) * (1 - Math.exp(-EASE_OUT * dt));

    const t = dist / DISTANCE;
    camera.position.copy(head).lerp(desired, t);

    // Hand-held feel: footstep bob, idle breathing, lean into turns, wider view when sprinting.
    time += dt;
    const speed = game.player?.speed ?? 0;
    const playing = !snap && game.machine?.playable;
    stride += speed * dt * 1.9;
    const walkK = Math.min(1, speed / 4);
    camera.position.y += playing ? Math.sin(stride * 2) * BOB * walkK : 0;
    camera.position.x += playing ? Math.cos(stride) * BOB * 0.5 * walkK * Math.cos(yaw) : 0;
    camera.position.z -= playing ? Math.cos(stride) * BOB * 0.5 * walkK * Math.sin(yaw) : 0;
    const swayYaw = Math.sin(time * 0.53) * SWAY * (1 - walkK * 0.5);
    const swayPitch = Math.sin(time * 0.71 + 1.3) * SWAY * 0.6;
    roll += (THREE.MathUtils.clamp(turnRate * 6, -1, 1) * ROLL - roll) * (1 - Math.exp(-6 * dt));
    turnRate *= Math.exp(-10 * dt);
    camera.rotation.set(-viewPitch + swayPitch, viewYaw + swayYaw, roll);
    const wantFov = speed > 5 ? SPRINT_FOV : BASE_FOV;
    fov += (wantFov - fov) * (1 - Math.exp(-4 * dt));
    if (Math.abs(camera.fov - fov - fovKick) > 0.01) {
      camera.fov = fov + fovKick;
      camera.updateProjectionMatrix();
    }
    // Shake (crate smash, lorry splash): decaying jitter, scaled by how close it was.
    if (shake.t > 0) {
      shake.t -= dt;
      const a = shake.amount * Math.max(0, shake.t / shake.len);
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
      camera.rotation.z += (Math.random() - 0.5) * a * 0.1;
    }
  }
  const shake = { t: 0, len: 1, amount: 0 };

  return {
    look,
    follow,
    get yaw() {
      return yaw;
    },
    /** Point the camera along a direction (e.g. the player's spawn facing). */
    setYawFromDirection(x, z) {
      yaw = Math.atan2(-x, -z);
    },
    setPitch(p) {
      pitch = THREE.MathUtils.clamp(p, PITCH_MIN, PITCH_MAX);
    },
    /**
     * Turn the view towards something that just happened (crate, lorry, horse) for a moment.
     * @param {{ x: number, y?: number, z: number }} at
     * @param {number} [seconds]
     */
    lookAt(at, seconds = 2.2) {
      if (beat && beat.t < beat.len * 0.5) return; // don't interrupt one that just started
      beat = { x: at.x, y: at.y ?? 1.5, z: at.z, t: 0, len: seconds };
    },
    get inBeat() {
      return !!beat;
    },
    /**
     * Shake the camera; weaker the further the event is from the camera.
     * @param {number} amount metres of jitter at the source
     * @param {number} seconds
     * @param {{ x: number, z: number }} [at] where it happened
     */
    /** Add degrees to the field of view right away (time travel). */
    setFovKick(v) {
      fovKick = v;
      camera.fov = fov + fovKick;
      camera.updateProjectionMatrix();
    },
    shake(amount, seconds, at) {
      const d = at ? Math.hypot(camera.position.x - at.x, camera.position.z - at.z) : 0;
      const a = amount * Math.max(0, 1 - d / 30);
      if (a <= shake.amount * (shake.t / shake.len)) return;
      shake.amount = a;
      shake.len = seconds;
      shake.t = seconds;
    },
  };
}

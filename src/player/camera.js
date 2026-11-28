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

  /** Mouse look; call before the player moves so movement uses this frame's yaw. */
  function look() {
    const { dx, dy } = game.input.consumeMouse();
    const sens = game.settings?.sensitivity ?? 0.0022;
    const inv = game.settings?.invertY ? -1 : 1;
    yaw -= dx * sens;
    pitch = THREE.MathUtils.clamp(pitch + dy * sens * inv, PITCH_MIN, PITCH_MAX);
  }

  /**
   * @param {number} dt
   * @param {THREE.Vector3} target player position (feet)
   * @param {boolean} [snap] jump straight there (spawn/teleport)
   */
  function follow(dt, target, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-FOLLOW * dt);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    // Shoulder pivot: right of the head. right = (cos, 0, -sin)
    head.set(target.x, target.y + HEAD_HEIGHT, target.z);
    desired.set(head.x + cos * SHOULDER, head.y, head.z - sin * SHOULDER);
    pivot.lerp(desired, k);
    if (snap) pivot.copy(desired);

    // Look direction (yaw, pitch) and the ideal camera spot behind the pivot.
    const cp = Math.cos(pitch);
    dir.set(-sin * cp, -Math.sin(pitch), -cos * cp);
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
    camera.rotation.set(-pitch, yaw, 0);
    // Shake (crate smash, lorry splash): decaying jitter, scaled by how close it was.
    if (shake.t > 0) {
      shake.t -= dt;
      const a = shake.amount * Math.max(0, shake.t / shake.len);
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
      camera.rotation.z = (Math.random() - 0.5) * a * 0.1;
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
     * Shake the camera; weaker the further the event is from the camera.
     * @param {number} amount metres of jitter at the source
     * @param {number} seconds
     * @param {{ x: number, z: number }} [at] where it happened
     */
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

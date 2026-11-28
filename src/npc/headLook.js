// Heads that turn to look at something (GAME_DESIGN feel: NPCs notice you).
// Applied after the animation mixer each frame, as an extra yaw on the Neck
// and Head bones, clamped and smoothed so it never snaps.
import * as THREE from 'three';

const MAX_YAW = 1.15; // radians either side
const MAX_PITCH = 0.35;
const EASE = 5; // 1/s
const _q = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _d = new THREE.Quaternion();
const _v = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

/**
 * The yaw (and pitch) a body facing `bodyYaw` must add to look at a point.
 * Pure; returns null when the point is behind (outside ±reach).
 * @param {{ x: number, y: number, z: number }} from eye position
 * @param {{ x: number, y: number, z: number }} to
 * @param {number} bodyYaw
 * @param {number} [reach] max angle off forward that still counts (radians)
 */
export function lookAngles(from, to, bodyYaw, reach = 1.9) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  let yaw = Math.atan2(dx, dz) - bodyYaw;
  while (yaw > Math.PI) yaw -= Math.PI * 2;
  while (yaw < -Math.PI) yaw += Math.PI * 2;
  if (Math.abs(yaw) > reach) return null;
  const pitch = Math.atan2(to.y - from.y, Math.hypot(dx, dz));
  return {
    yaw: Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw)),
    pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch)),
  };
}

/**
 * @param {THREE.Object3D} rigObject the model (contains Neck/Head bones)
 */
export function createHeadLook(rigObject) {
  const neck = rigObject.getObjectByName('Neck');
  const head = rigObject.getObjectByName('Head');
  const state = { yaw: 0, pitch: 0 };
  // The look is added on top of the animated pose. When no clip rewrites these
  // bones (idle without head keys, standing still, stopped mixer) the previous
  // frame's turn would otherwise stay in the bone and be added again, so heads
  // kept spinning. Remember each bone's pose before the turn and what we left
  // there; if nothing changed it since, put the clean pose back first.
  const bones = [neck, head].filter(Boolean).map((bone) => ({
    bone,
    base: bone.quaternion.clone(),
    left: bone.quaternion.clone(),
    touched: false,
  }));
  function restore() {
    for (const b of bones) {
      if (b.touched && b.bone.quaternion.equals(b.left)) b.bone.quaternion.copy(b.base);
      b.base.copy(b.bone.quaternion);
      b.touched = false;
    }
  }
  function remember() {
    for (const b of bones) {
      b.left.copy(b.bone.quaternion);
      b.touched = true;
    }
  }

  /** Rotate a bone by a world-space rotation `_d` (works under any parent). */
  function turn(bone, amountYaw, amountPitch, bodyYaw) {
    bone.parent.getWorldQuaternion(_pq);
    // yaw about world up, pitch about the body's right axis
    _d.setFromAxisAngle(Y, amountYaw);
    _v.copy(X).applyAxisAngle(Y, bodyYaw);
    _q.setFromAxisAngle(_v, -amountPitch);
    _d.multiply(_q);
    _q.copy(_pq).invert().multiply(_d).multiply(_pq);
    bone.quaternion.premultiply(_q);
  }

  return {
    /**
     * Call right after mixer.update().
     * @param {number} dt
     * @param {{ x: number, y: number, z: number } | null} target world point, or null to look ahead
     * @param {THREE.Object3D} root the character's root (position + yaw)
     */
    update(dt, target, root) {
      if (!neck || !head) return;
      restore();
      let want = { yaw: 0, pitch: 0 };
      if (target) {
        const eye = { x: root.position.x, y: root.position.y + 1.6, z: root.position.z };
        want = lookAngles(eye, target, root.rotation.y) ?? want;
      }
      const k = 1 - Math.exp(-EASE * dt);
      state.yaw += (want.yaw - state.yaw) * k;
      state.pitch += (want.pitch - state.pitch) * k;
      if (Math.abs(state.yaw) < 1e-3 && Math.abs(state.pitch) < 1e-3) return;
      root.updateMatrixWorld(true);
      turn(neck, state.yaw * 0.4, state.pitch * 0.3, root.rotation.y);
      neck.updateMatrixWorld(true);
      turn(head, state.yaw * 0.6, state.pitch * 0.7, root.rotation.y);
      remember();
    },
  };
}

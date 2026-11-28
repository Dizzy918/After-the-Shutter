// Procedural arm and head gestures layered on top of the model's clips (the
// character models only have idle/walk/run/cheer/interact/jump/sit/stand).
// Each pose is a set of rotations in the character's own frame — x = pitch
// (negative swings a hanging arm forward/up), y = turn, z = roll (negative
// moves a right hand outwards) — applied after the mixer, like the head look.
// Poses are written for the right arm; `L` versions are mirrored.
import * as THREE from 'three';

/**
 * name → { pose: {bone: [x,y,z]}, beat: {bone: [x,y,z]}, rate (Hz), mirror (also do the left arm) }
 * Bones: UpperArm, LowerArm (per side), Head, Torso, Abdomen.
 */
export const FIST_CURL = -1.5;
export const GESTURES = {
  // Talking with one hand: forearm up in front, small beats on the words.
  talk: { pose: { UpperArmR: [-0.5, 0, -0.1], LowerArmR: [-1.25, 0, 0], Head: [0.04, 0, 0] }, beat: { LowerArmR: [0.22, 0, 0.08], Head: [0.05, 0, 0] }, rate: 2.2 },
  // Both hands open, explaining.
  explain: { pose: { UpperArmR: [-0.35, 0, -0.2], LowerArmR: [-1.1, 0.25, 0], UpperArmL: [-0.3, 0, 0.18], LowerArmL: [-1.0, -0.2, 0] }, beat: { LowerArmR: [0.2, 0, 0], LowerArmL: [-0.18, 0, 0], Head: [0.05, 0, 0] }, rate: 1.8 },
  // Kearney on the crate: right fist raised high, left hand out to the crowd.
  orate: { pose: { UpperArmR: [-2.35, 0, -0.3], LowerArmR: [-0.55, 0, 0], FingersR: [FIST_CURL, 0, 0], UpperArmL: [-0.7, 0, 0.35], LowerArmL: [-0.5, -0.2, 0], Torso: [-0.06, 0, 0] }, beat: { UpperArmR: [0.32, 0, 0], LowerArmR: [0.2, 0, 0], Head: [0.06, 0, 0] }, rate: 1.25 },
  // A striker's chant: fist punched up in time.
  fist: { pose: { UpperArmR: [-2.75, 0, -0.3], LowerArmR: [-0.85, 0, 0], FingersR: [FIST_CURL, 0, 0] }, beat: { UpperArmR: [0.32, 0, 0], LowerArmR: [0.25, 0, 0] }, rate: 2.0 },
  // Pointing at something ahead (police at a suspect).
  point: { pose: { UpperArmR: [-1.5, 0.1, -0.05], LowerArmR: [-0.12, 0, 0], Head: [0.05, 0, 0] }, beat: { UpperArmR: [0.06, 0, 0] }, rate: 3 },
  // Shrug: elbows bent, palms out.
  shrug: { pose: { UpperArmR: [-0.15, 0, -0.32], LowerArmR: [-1.25, 0.5, 0], UpperArmL: [-0.15, 0, 0.32], LowerArmL: [-1.25, -0.5, 0], Head: [0, 0, 0.08] }, beat: {}, rate: 0 },
  // An officer standing easy: hands clasped behind the back.
  behindBack: { pose: { UpperArmR: [0.5, 0, -0.12], LowerArmR: [0.15, 0, 1.2], UpperArmL: [0.5, 0, 0.12], LowerArmL: [0.15, 0, -1.2] }, beat: {}, rate: 0 },
  // Hands on hips (Mrs Doyle in her doorway, a docker waiting).
  hips: { pose: { UpperArmR: [0.05, 0, -0.55], LowerArmR: [-0.2, 0, 1.6], UpperArmL: [0.05, 0, 0.55], LowerArmL: [-0.2, 0, -1.6] }, beat: {}, rate: 0 },
  // Drinking: bottle hand to the mouth.
  drink: { pose: { UpperArmR: [-1.1, 0, 0.38], LowerArmR: [-1.65, 0, 0], Head: [-0.25, 0, 0] }, beat: {}, rate: 0 },
  // Touching the cap brim.
  tipCap: { pose: { UpperArmR: [-1.35, 0, 0.2], LowerArmR: [-1.95, 0, 0], Head: [0.12, 0, 0] }, beat: {}, rate: 0 },
  // Holding a paper up in front with both hands.
  read: { pose: { UpperArmR: [-0.5, 0, -0.05], LowerArmR: [-1.2, 0.45, 0], UpperArmL: [-0.5, 0, 0.05], LowerArmL: [-1.2, -0.45, 0], Head: [0.2, 0, 0] }, beat: {}, rate: 0 },
  // --- The traveller's actions (player.act) ---
  // Hold something out to someone.
  give: { pose: { UpperArmR: [-1.15, 0, 0.05], LowerArmR: [-0.35, 0, 0], Torso: [0.1, 0, 0], Head: [0.08, 0, 0] }, beat: {}, rate: 0 },
  // Reach for a handle, rope or latch in front.
  reach: { pose: { UpperArmR: [-1.25, 0, 0.1], LowerArmR: [-0.3, 0, 0], UpperArmL: [-0.5, 0, 0.1], LowerArmL: [-0.6, 0, 0], Torso: [0.18, 0, 0], Head: [0.12, 0, 0] }, beat: {}, rate: 0 },
  // Haul a lever with both hands.
  pull: { pose: { UpperArmR: [-1.05, 0, 0.2], LowerArmR: [-0.55, 0, 0], UpperArmL: [-1.05, 0, -0.2], LowerArmL: [-0.55, 0, 0], Torso: [-0.15, 0, 0] }, beat: { UpperArmR: [0.2, 0, 0], UpperArmL: [0.2, 0, 0], Torso: [-0.06, 0, 0] }, rate: 0.9 },
  // A low, quick hand into a pocket.
  pickpocket: { pose: { UpperArmR: [-0.55, 0, 0.2], LowerArmR: [-0.45, 0, 0], Torso: [0.15, 0.15, 0], Head: [0.15, 0, 0] }, beat: {}, rate: 0 },
  // Bend down to pick something up (no knee bend in the rig: bow at the waist).
  pickup: { pose: { Abdomen: [0.35, 0, 0], Torso: [0.4, 0, 0], UpperArmR: [-0.55, 0, 0.1], LowerArmR: [-0.25, 0, 0], Head: [0.15, 0, 0] }, beat: {}, rate: 0 },
  // Set something down.
  putDown: { pose: { Abdomen: [0.2, 0, 0], Torso: [0.25, 0, 0], UpperArmR: [-0.5, 0, 0.05], LowerArmR: [-0.3, 0, 0] }, beat: {}, rate: 0 },
  // A throw: arm cocked back over the shoulder, then whipped through.
  windup: { pose: { UpperArmR: [-2.5, 0, -0.45], LowerArmR: [-1.3, 0, 0], Torso: [-0.15, -0.35, 0], UpperArmL: [-0.9, 0, 0.2] }, beat: {}, rate: 0 },
  release: { pose: { UpperArmR: [-1.35, 0, 0.1], LowerArmR: [-0.05, 0, 0], Torso: [0.2, 0.3, 0], UpperArmL: [-0.2, 0, 0.1] }, beat: {}, rate: 0 },
  // A whistle to the lips.
  whistle: { pose: { UpperArmR: [-1.1, 0, 0.38], LowerArmR: [-1.65, 0, 0], Head: [-0.12, 0, 0], Torso: [-0.08, 0, 0] }, beat: { Torso: [0.04, 0, 0] }, rate: 3 },
  // Posing for the photograph: hands on hips, chin up.
  proud: { pose: { UpperArmR: [0.05, 0, -0.55], LowerArmR: [-0.2, 0, 1.6], UpperArmL: [0.05, 0, 0.55], LowerArmL: [-0.2, 0, -1.6], Head: [-0.12, 0, 0], Torso: [-0.06, 0, 0] }, beat: {}, rate: 0 },
  // Waving a newspaper overhead (Alfie).
  wave: { pose: { UpperArmR: [-2.5, 0, -0.45], LowerArmR: [-0.4, 0, 0] }, beat: { UpperArmR: [0, 0, 0.3], LowerArmR: [0, 0, 0.35] }, rate: 2.6 },
};

/** Anim states of npc.js that bring a gesture with them. */
export const GESTURE_FOR_ANIM = {
  gesture: 'talk',
  gestureBig: 'orate',
  drink: 'drink',
  tipCap: 'tipCap',
  read: 'read',
};

/**
 * Body-frame angles for every bone at time t (s) and weight w (0..1). Pure.
 * @returns {Record<string, number[]>}
 */
export function gestureAngles(name, t, w, phase = 0) {
  const g = GESTURES[name];
  if (!g || w <= 0) return {};
  const out = {};
  const s = g.rate ? Math.sin((t * g.rate + phase) * Math.PI * 2) : 0;
  const bones = new Set([...Object.keys(g.pose), ...Object.keys(g.beat)]);
  for (const b of bones) {
    const p = g.pose[b] ?? [0, 0, 0];
    const k = g.beat[b] ?? [0, 0, 0];
    out[b] = [0, 1, 2].map((i) => (p[i] + k[i] * s) * w);
  }
  return out;
}

const _pq = new THREE.Quaternion();
const _d = new THREE.Quaternion();
const _yaw = new THREE.Quaternion();
const _e = new THREE.Euler();
const Y = new THREE.Vector3(0, 1, 0);

/**
 * @param {THREE.Object3D} rigObject the model (contains the arm bones)
 */
export function createGestures(rigObject) {
  const bones = {};
  for (const n of ['UpperArmR', 'LowerArmR', 'UpperArmL', 'LowerArmL', 'FingersR', 'FingersL', 'Head', 'Torso', 'Abdomen']) bones[n] = rigObject.getObjectByName(n) ?? null;
  const ok = bones.UpperArmR && bones.LowerArmR && bones.UpperArmL && bones.LowerArmL;
  // Bones the current clip doesn't key keep whatever we set last frame, so
  // remember each bone's rotation before and after our turn, and undo ours
  // when the mixer hasn't written a fresh value (no drift, clean fade-out).
  const before = {};
  const after = {};
  for (const n of Object.keys(bones)) if (bones[n]) { before[n] = bones[n].quaternion.clone(); after[n] = null; }
  function restore() {
    for (const n of Object.keys(bones)) {
      const b = bones[n];
      if (b && after[n] && b.quaternion.equals(after[n])) b.quaternion.copy(before[n]);
      if (b) after[n] = null;
    }
  }
  /** Active and fading gestures: { name, t, w, until, phase, left } */
  let layers = [];

  /** Rotate a bone by body-frame angles about its own pivot (works under any parent). */
  function turn(bone, a, bodyYaw) {
    bone.parent.getWorldQuaternion(_pq);
    _yaw.setFromAxisAngle(Y, bodyYaw);
    _d.setFromEuler(_e.set(a[0], a[1], a[2], 'YXZ'));
    _d.premultiply(_yaw).multiply(_yaw.invert()); // body frame → world
    _d.premultiply(_pq.clone().invert()).multiply(_pq); // world → parent-local
    bone.quaternion.premultiply(_d);
  }

  return {
    get active() {
      return layers.some((l) => l.until > l.t);
    },
    /** Is a gesture other than `name` playing? */
    busyExcept(name) {
      return layers.some((l) => l.until > l.t && l.name !== name);
    },
    /**
     * Start (or keep) a gesture. seconds = Infinity holds it until stop().
     * @param {string} name key of GESTURES
     * @param {{ left?: boolean }} [o] mirror a one-handed gesture to the left hand
     */
    start(name, seconds = 2, o = {}) {
      if (!GESTURES[name]) return;
      const cur = layers.find((l) => l.name === name && l.until > l.t);
      if (cur) {
        cur.until = Math.max(cur.until, cur.t + seconds);
        return;
      }
      for (const l of layers) l.until = Math.min(l.until, l.t); // others fade out
      layers.push({ name, t: 0, w: 0, until: seconds, phase: Math.random(), left: !!o.left });
    },
    stop(name) {
      for (const l of layers) if (!name || l.name === name) l.until = Math.min(l.until, l.t);
    },
    /** Call right after mixer.update(). */
    update(dt, root) {
      if (!ok) return;
      restore();
      if (!layers.length) return;
      const sum = {};
      for (const l of layers) {
        l.t += dt;
        const target = l.t < l.until ? 1 : 0;
        l.w += (target - l.w) * (1 - Math.exp(-dt * 7));
        const a = gestureAngles(l.name, l.t, l.w, l.phase);
        for (const [b, v] of Object.entries(a)) {
          const bone = l.left ? b.replace(/R$/, '_').replace(/L$/, 'R').replace(/_$/, 'L') : b;
          const m = l.left && bone !== b ? [v[0], -v[1], -v[2]] : v;
          const acc = (sum[bone] ??= [0, 0, 0]);
          acc[0] += m[0]; acc[1] += m[1]; acc[2] += m[2];
        }
      }
      layers = layers.filter((l) => l.t < l.until || l.w > 0.01);
      root.updateMatrixWorld(true);
      // Parents first, so children turn with the updated parent.
      for (const n of ['Abdomen', 'Torso', 'Head', 'UpperArmR', 'UpperArmL', 'LowerArmR', 'LowerArmL']) {
        const a = sum[n];
        if (!a || !bones[n]) continue;
        before[n].copy(bones[n].quaternion);
        turn(bones[n], a, root.rotation.y);
        after[n] = bones[n].quaternion.clone();
        bones[n].updateMatrixWorld(true);
      }
    },
  };
}

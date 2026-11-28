// Victorian building details for the 1926 street (round-2 item 16): pitched
// slate roofs with brick gable ends and a ridge, chimney stacks with pots on
// the ridge, a stone cornice under the eaves, a dark plinth, front doors with
// fanlights and steps, and cast-iron drainpipes. Everything goes into the
// static builder, so it merges into the same few draw calls.
import * as THREE from 'three';

/**
 * Ridge of a gable roof over a footprint: along its longer side. Pure.
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} r
 */
export function ridgeOf(r) {
  const alongX = r.maxX - r.minX >= r.maxZ - r.minZ;
  return {
    alongX,
    cx: (r.minX + r.maxX) / 2,
    cz: (r.minZ + r.maxZ) / 2,
    len: alongX ? r.maxX - r.minX : r.maxZ - r.minZ,
    half: (alongX ? r.maxZ - r.minZ : r.maxX - r.minX) / 2,
  };
}

/** A flat triangle (gable end) in the XY plane, base `w`, height `h`, extruded `d`. */
function gableGeometry(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

/**
 * Pitched roof: two slate slopes, brick gable ends, a ridge cap.
 * @param {import('./builder.js').StaticBuilder} b
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} r footprint
 * @param {number} h wall height (eaves)
 * @param {{ wall: string, pitch?: number, overhang?: number }} o
 * @returns {{ ridgeY: number } & ReturnType<typeof ridgeOf>}
 */
export function pitchedRoof(b, r, h, o) {
  const R = ridgeOf(r);
  const pitch = o.pitch ?? Math.min(3, R.half * 0.75);
  const over = o.overhang ?? 0.32;
  const angle = Math.atan2(pitch, R.half);
  const slope = Math.hypot(R.half + over, pitch * (1 + over / R.half));
  const len = R.len + 0.3;
  const mat = R.alongX ? 'slate' : 'slateZ';
  for (const side of [-1, 1]) {
    // Centre of each slope, half-way up, pushed out over the eaves.
    const off = (R.half + over) / 2;
    const y = h + pitch / 2 - (over / R.half) * pitch / 2 + 0.06;
    if (R.alongX) b.boxAt(mat, R.cx, y, R.cz + side * off, len, 0.12, slope, 0, side * angle);
    else b.boxAt(mat, R.cx + side * off, y, R.cz, slope, 0.12, len, 0, 0, -side * angle);
  }
  // Gable ends in the wall's brick.
  for (const end of [-1, 1]) {
    const g = gableGeometry(R.half * 2, pitch, 0.3);
    if (R.alongX) b.add(o.wall, g, R.cx + end * (R.len / 2 - 0.15), h, R.cz, 0, Math.PI / 2, 0);
    else b.add(o.wall, g, R.cx, h, R.cz + end * (R.len / 2 - 0.15), 0, 0, 0);
  }
  // Ridge cap.
  if (R.alongX) b.boxAt('ridge', R.cx, h + pitch + 0.08, R.cz, len + 0.05, 0.16, 0.26);
  else b.boxAt('ridge', R.cx, h + pitch + 0.08, R.cz, 0.26, 0.16, len + 0.05);
  return { ...R, ridgeY: h + pitch };
}

/**
 * Chimney stacks on the ridge, each with a cap and 2–4 pots. Returns pot tops for the smoke.
 * @returns {number[][]}
 */
export function chimneyStacks(b, roof, wall, every = 5.5) {
  const tops = [];
  const n = Math.max(1, Math.floor(roof.len / every));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    const x = roof.alongX ? roof.cx + t * roof.len : roof.cx;
    const z = roof.alongX ? roof.cz : roof.cz + t * roof.len;
    const w = roof.alongX ? 1.4 : 0.7;
    const d = roof.alongX ? 0.7 : 1.4;
    const top = roof.ridgeY + 1.3;
    b.boxAt(wall, x, top - 1.1, z, w, 2.2, d);
    b.boxAt('stone', x, top + 0.06, z, w + 0.16, 0.14, d + 0.16); // cap
    const pots = 2 + ((i * 7 + Math.round(Math.abs(x) * 3)) % 3);
    for (let p = 0; p < pots; p++) {
      const k = (p + 0.5) / pots - 0.5;
      const px = roof.alongX ? x + k * (w - 0.3) : x;
      const pz = roof.alongX ? z : z + k * (d - 0.3);
      b.cylinder('pot', px, top + 0.38, pz, 0.1, 0.13, 0.5, 8);
      if (p === Math.floor(pots / 2)) tops.push([px, top + 0.65, pz]); // one plume per stack
    }
  }
  return tops;
}

/** Stone cornice under the eaves and a dark plinth at the foot of the walls. */
export function cornice(b, r, h) {
  b.box('stone', r.minX - 0.12, r.maxX + 0.12, h - 0.32, h - 0.06, r.minZ - 0.12, r.maxZ + 0.12);
  b.box('stone', r.minX - 0.06, r.maxX + 0.06, h - 0.5, h - 0.4, r.minZ - 0.06, r.maxZ + 0.06);
  b.box('plinth', r.minX - 0.05, r.maxX + 0.05, 0, 0.5, r.minZ - 0.05, r.maxZ + 0.05);
}

const DOOR_PAINTS = ['paintGreen', 'paintRed', 'doorBlack', 'paintGreen', 'doorBlue'];

/**
 * Front doors between the ground-floor windows of a face (every other gap),
 * with a lit fanlight, a frame and a stone step.
 */
export function frontDoors(b, face, r, { spacing = 2.6, width = 1.0 } = {}) {
  const alongX = face === 'n' || face === 's';
  const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const n = Math.floor((a1 - a0 - width - 0.6) / spacing);
  if (n < 2) return;
  const step = (a1 - a0) / (n + 1);
  const out = face === 'e' ? r.maxX : face === 'w' ? r.minX : face === 'n' ? r.minZ : r.maxZ;
  const sign = face === 'e' || face === 's' ? 1 : -1;
  let k = 0;
  for (let i = 1; i < n; i += 2) {
    const a = a0 + (i + 0.5) * step;
    const paint = DOOR_PAINTS[(((k++ + Math.round(a)) % DOOR_PAINTS.length) + DOOR_PAINTS.length) % DOOR_PAINTS.length];
    // (along, y, size along, size up, out, depth)
    const parts = [
      [paint, 0, 1.16, 0.94, 2.1, 0.03, 0.06], // door leaf
      ['windowFrame', 0, 2.36, 1.14, 0.12, 0.06, 0.08], // transom
      ['windowLitDim', 0, 2.62, 0.9, 0.4, 0.03, 0.04], // fanlight
      ['stone', 0, 2.92, 1.36, 0.16, 0.08, 0.14], // head
      ['stone', -0.62, 1.4, 0.14, 2.8, 0.06, 0.1], // surround
      ['stone', 0.62, 1.4, 0.14, 2.8, 0.06, 0.1],
      ['stone', 0, 0.08, 1.5, 0.16, 0.25, 0.5], // step
      ['brass', 0.32, 1.1, 0.06, 0.06, 0.09, 0.04], // knob
    ];
    for (const [m, da, y, sa, sy, o, d] of parts) {
      const p = out + sign * o;
      if (alongX) b.boxAt(m, a + da, y, p, sa, sy, d);
      else b.boxAt(m, p, y, a + da, d, sy, sa);
    }
  }
}

/** Cast-iron drainpipes down a face, with hopper heads under the eaves. */
export function drainpipes(b, face, r, h) {
  const alongX = face === 'n' || face === 's';
  const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const out = (face === 'e' ? r.maxX : face === 'w' ? r.minX : face === 'n' ? r.minZ : r.maxZ) + (face === 'e' || face === 's' ? 0.12 : -0.12);
  const count = Math.max(2, Math.round((a1 - a0) / 9) + 1);
  for (let i = 0; i < count; i++) {
    const a = a0 + 0.35 + (i / (count - 1)) * (a1 - a0 - 0.7);
    const [x, z] = alongX ? [a, out] : [out, a];
    b.cylinder('iron', x, h / 2, z, 0.055, 0.055, h - 0.2, 6);
    b.boxAt('iron', x, h - 0.55, z, 0.24, 0.26, 0.24);
  }
}

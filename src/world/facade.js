// Facade helpers shared by the past and the present: window grids on building faces.

/** Deterministic 0..1 hash (stable window patterns, skyline variety). */
export function hash(x, y, z) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Window grid on one face of an axis-aligned building.
 * @param {import('./builder.js').StaticBuilder} b
 * @param {'n'|'s'|'e'|'w'} face
 * @param {{minX:number,maxX:number,minZ:number,maxZ:number}} r footprint
 * @param {number} h building height
 * @param {(y:number, along:number) => boolean} [keep] skip windows where this returns false
 * @param {{ lit?: string, dark?: string, litRatio?: number, width?: number, height?: number, floorH?: number, firstY?: number, spacing?: number, frame?: string | null, collect?: any[] }} [opts]
 *   collect: lit windows are pushed here as { face, x, y, z, w, h } (centre of the glass)
 *   frame: material for glazing bars, sill and lintel (default: 'windowFrame' when the palette has it, i.e. 1926)
 */
export function windowGrid(b, face, r, h, keep = () => true, opts = {}) {
  const {
    lit = 'windowLit', dark = 'windowDark', litRatio = 0.35,
    width = 1.0, height = 1.4, floorH = 3, firstY = 2, spacing = 2.6,
  } = opts;
  const frame = opts.frame !== undefined ? opts.frame : b.materials.windowFrame ? 'windowFrame' : null;
  const litDim = b.materials.windowLitDim && lit === 'windowLit' ? 'windowLitDim' : lit;
  const alongX = face === 'n' || face === 's';
  const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const n = Math.floor((a1 - a0 - width - 0.6) / spacing);
  if (n < 1) return;
  const step = (a1 - a0) / (n + 1);
  for (let y = firstY; y + height < h - 0.6; y += floorH) {
    for (let i = 1; i <= n; i++) {
      const a = a0 + i * step;
      if (!keep(y, a)) continue;
      const roll = hash(a, y, face.charCodeAt(0));
      const mat = roll < litRatio ? (roll < litRatio * 0.4 ? litDim : lit) : dark;
      const cy = y + height / 2;
      if (opts.collect && mat !== dark) {
        const [x, z] = face === 'e' ? [r.maxX + 0.08, a] : face === 'w' ? [r.minX - 0.08, a] : face === 'n' ? [a, r.minZ - 0.08] : [a, r.maxZ + 0.08];
        opts.collect.push({ face, x, y: cy, z, w: width, h: height });
      }
      if (face === 'e') b.boxAt(mat, r.maxX + 0.03, cy, a, 0.08, height, width);
      else if (face === 'w') b.boxAt(mat, r.minX - 0.03, cy, a, 0.08, height, width);
      else if (face === 'n') b.boxAt(mat, a, cy, r.minZ - 0.03, width, height, 0.08);
      else b.boxAt(mat, a, cy, r.maxZ + 0.03, width, height, 0.08);
      if (frame) windowFrame(b, frame, face, r, a, y, width, height);
    }
  }
}

/**
 * Sash-window frame in front of one window: centre and cross glazing bars,
 * a stone-ish sill below and a lintel above (all in one merged material).
 */
function windowFrame(b, mat, face, r, a, y, width, height) {
  const out = face === 'e' ? r.maxX + 0.08 : face === 'w' ? r.minX - 0.08 : face === 'n' ? r.minZ - 0.08 : r.maxZ + 0.08;
  // (along, up, size along, size up, depth out)
  const parts = [
    [0, height / 2, 0.06, height, 0.04], // centre bar
    [0, height * 0.55, width, 0.05, 0.04], // meeting rail
    [0, -0.06, width + 0.24, 0.1, 0.16], // sill
    [0, height + 0.07, width + 0.16, 0.14, 0.08], // lintel
    [-width / 2, height / 2, 0.06, height, 0.05], // side frames
    [width / 2, height / 2, 0.06, height, 0.05],
  ];
  for (const [da, dy, sa, sy, d] of parts) {
    const cy = y + dy;
    if (face === 'e' || face === 'w') b.boxAt(mat, out, cy, a + da, d, sy, sa);
    else b.boxAt(mat, a + da, cy, out, sa, sy, d);
  }
}

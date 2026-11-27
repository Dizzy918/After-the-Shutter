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
 * @param {{ lit?: string, dark?: string, litRatio?: number, width?: number, height?: number, floorH?: number, firstY?: number, spacing?: number }} [opts]
 */
export function windowGrid(b, face, r, h, keep = () => true, opts = {}) {
  const {
    lit = 'windowLit', dark = 'windowDark', litRatio = 0.35,
    width = 1.0, height = 1.4, floorH = 3, firstY = 2, spacing = 2.6,
  } = opts;
  const alongX = face === 'n' || face === 's';
  const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  const n = Math.floor((a1 - a0 - width - 0.6) / spacing);
  if (n < 1) return;
  const step = (a1 - a0) / (n + 1);
  for (let y = firstY; y + height < h - 0.6; y += floorH) {
    for (let i = 1; i <= n; i++) {
      const a = a0 + i * step;
      if (!keep(y, a)) continue;
      const mat = hash(a, y, face.charCodeAt(0)) < litRatio ? lit : dark;
      const cy = y + height / 2;
      if (face === 'e') b.boxAt(mat, r.maxX + 0.03, cy, a, 0.08, height, width);
      else if (face === 'w') b.boxAt(mat, r.minX - 0.03, cy, a, 0.08, height, width);
      else if (face === 'n') b.boxAt(mat, a, cy, r.minZ - 0.03, width, height, 0.08);
      else b.boxAt(mat, a, cy, r.maxZ + 0.03, width, height, 0.08);
    }
  }
}

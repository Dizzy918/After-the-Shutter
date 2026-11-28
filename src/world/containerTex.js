// Shipping-container skin, drawn in code (free realism pass): corrugated
// steel ribs with a matching normal map, top and bottom rails, corner posts,
// rust streaks running down from the roof and grime along the base. The map
// is near-white so each container's instance colour tints it.
import * as THREE from 'three';

const RIBS = 22;

/** Corrugation height 0..1 across the side (u 0..1): flat-topped trapezoid ribs. Pure. */
export function ribHeight(u) {
  const f = (u * RIBS) % 1;
  if (f < 0.15) return f / 0.15;
  if (f < 0.5) return 1;
  if (f < 0.65) return 1 - (f - 0.5) / 0.15;
  return 0;
}

let cached = null;

/** @returns {{ map: THREE.Texture, normalMap: THREE.Texture } | null} */
export function containerTextures() {
  if (cached || typeof document === 'undefined') return cached;
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // Ribs: lit flats, darker recesses.
  for (let x = 0; x < W; x++) {
    const h = ribHeight(x / W);
    const v = Math.round(205 + h * 40);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 1, H);
  }
  // Rails and corner posts.
  g.fillStyle = 'rgba(40,40,40,0.55)';
  g.fillRect(0, 0, W, 12);
  g.fillRect(0, H - 16, W, 16);
  g.fillRect(0, 0, 10, H);
  g.fillRect(W - 10, 0, 10, H);
  // Rust streaks from the roof rail and from the odd dent.
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    const y0 = rnd() < 0.7 ? 10 : rnd() * H * 0.6;
    const len = 30 + rnd() * 140;
    const grd = g.createLinearGradient(0, y0, 0, y0 + len);
    grd.addColorStop(0, 'rgba(110,55,25,0.55)');
    grd.addColorStop(1, 'rgba(110,55,25,0)');
    g.fillStyle = grd;
    g.fillRect(x, y0, 1.5 + rnd() * 4, len);
  }
  // Grime along the base and a few scuffs.
  const base = g.createLinearGradient(0, H * 0.65, 0, H);
  base.addColorStop(0, 'rgba(50,45,40,0)');
  base.addColorStop(1, 'rgba(50,45,40,0.5)');
  g.fillStyle = base;
  g.fillRect(0, H * 0.65, W, H * 0.35);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(30,30,30,${0.08 + rnd() * 0.15})`;
    g.fillRect(rnd() * W, rnd() * H, 4 + rnd() * 30, 1 + rnd() * 3);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  // Normal map from the rib profile (slopes along u).
  const n = document.createElement('canvas');
  n.width = W;
  n.height = 4;
  const ng = n.getContext('2d');
  const img = ng.createImageData(W, 4);
  for (let x = 0; x < W; x++) {
    const d = (ribHeight((x + 1) / W) - ribHeight((x - 1 + W) / W)) * 3;
    const len = Math.hypot(d, 1);
    for (let y = 0; y < 4; y++) {
      const i = (y * W + x) * 4;
      img.data[i] = Math.round((-d / len * 0.5 + 0.5) * 255);
      img.data[i + 1] = 128;
      img.data[i + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ng.putImageData(img, 0, 0);
  const normalMap = new THREE.CanvasTexture(n);
  cached = { map, normalMap };
  return cached;
}

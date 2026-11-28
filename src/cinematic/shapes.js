// Point clouds the cinematic particles morph between. Each returns a
// Float32Array of n × (x, y, z), roughly within ±4 units of the origin.
// Pure maths except textShape (needs a canvas).

/** Small seeded random so every load looks the same. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** Drifting dust filling a wide, shallow box (the 1926 fog). */
export function dust(n, seed = 2) {
  const r = rng(seed);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = (r() - 0.5) * 18;
    out[i * 3 + 1] = (r() - 0.5) * 10;
    out[i * 3 + 2] = (r() - 0.5) * 8 - 1;
  }
  return out;
}

/**
 * A butterfly from Temple Fay's butterfly curve, filled towards its outline.
 * r = e^cos t − 2 cos 4t − sin^5(t / 12)
 */
export function butterfly(n, scale = 0.9, seed = 3) {
  const r = rng(seed);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 24;
    const rad = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.sin(t / 12) ** 5;
    // Most points on the curve, some filling the wings.
    const fill = r() < 0.72 ? 1 : Math.sqrt(r());
    const x = Math.sin(t) * rad * fill;
    const y = Math.cos(t) * rad * fill;
    out[i * 3] = x * scale;
    out[i * 3 + 1] = (y - 0.4) * scale;
    out[i * 3 + 2] = (r() - 0.5) * 0.25;
  }
  return out;
}

/**
 * A six-blade camera shutter (iris) seen from the front.
 * @param {number} aperture radius of the hole (0 = closed)
 */
export function iris(n, aperture = 1, seed = 4) {
  const r = rng(seed);
  const out = new Float32Array(n * 3);
  const R = 3.2;
  const blades = 6;
  for (let i = 0; i < n; i++) {
    const kind = r();
    let rad;
    let ang;
    if (kind < 0.5) {
      // Blade edges: curved lines spiralling from the aperture to the rim.
      const k = Math.floor(r() * blades);
      const s = r();
      rad = aperture + s * (R - aperture);
      ang = (k / blades) * Math.PI * 2 + s * 1.1 + (r() - 0.5) * 0.02;
    } else if (kind < 0.78) {
      // Lens barrel rings.
      rad = R + (r() < 0.5 ? 0 : 0.35) + (r() - 0.5) * 0.04;
      ang = r() * Math.PI * 2;
    } else {
      // Faint fill of the blades.
      rad = aperture + Math.sqrt(r()) * (R - aperture);
      ang = r() * Math.PI * 2;
    }
    out[i * 3] = Math.cos(ang) * rad;
    out[i * 3 + 1] = Math.sin(ang) * rad;
    out[i * 3 + 2] = (r() - 0.5) * 0.15;
  }
  return out;
}

/**
 * Points filling the letters of `text`, centred, `width` units wide.
 * Without a DOM it falls back to dust.
 */
export function textShape(n, text, width = 9, seed = 5) {
  if (typeof document === 'undefined') return dust(n, seed);
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 260;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 200;
  for (; size > 20; size -= 6) {
    g.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
    if (g.measureText(text).width < c.width * 0.94) break;
  }
  g.fillText(text, c.width / 2, c.height / 2);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const hits = [];
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) if (data[(y * c.width + x) * 4 + 3] > 128) hits.push(x, y);
  }
  const r = rng(seed);
  const out = new Float32Array(n * 3);
  const k = width / c.width;
  if (!hits.length) return dust(n, seed);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(r() * (hits.length / 2)) * 2;
    out[i * 3] = (hits[j] - c.width / 2 + r() * 2) * k;
    out[i * 3 + 1] = -(hits[j + 1] - c.height / 2 + r() * 2) * k;
    out[i * 3 + 2] = (r() - 0.5) * 0.2;
  }
  return out;
}

// The Thames (GAME_DESIGN §2 mood): a real reflective water surface with
// moving waves (three's Water: planar reflection + scrolling normal map).
// The old textured water box stays underneath as the low-quality fallback.
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';

/**
 * A tileable wave normal map drawn on a canvas (no file needed): a few
 * integer-frequency waves plus value noise, so it repeats seamlessly.
 * @returns {THREE.Texture | null} null outside the browser (tests)
 */
export function waveNormals(size = 256) {
  if (typeof document === 'undefined') return null;
  const h = new Float32Array(size * size);
  const TAU = Math.PI * 2;
  const waves = [
    [3, 1, 0.9, 0.3], [1, 4, 0.7, 1.7], [5, -2, 0.45, 2.2], [-4, 6, 0.3, 0.8], [9, 7, 0.18, 4.1], [-11, 5, 0.12, 2.9], [13, -12, 0.08, 0.4],
  ];
  // tileable value noise on a 16-cell grid
  const G = 16;
  const grid = Array.from({ length: G * G }, () => Math.random());
  const noise = (u, v) => {
    const x = u * G;
    const y = v * G;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const g = (i, j) => grid[((j % G) + G) % G * G + (((i % G) + G) % G)];
    const s = (t) => t * t * (3 - 2 * t);
    const a = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * s(fx);
    const b = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * s(fx);
    return a + (b - a) * s(fy);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let sum = noise(u, v) * 0.35;
      for (const [kx, ky, amp, ph] of waves) sum += Math.sin(TAU * (kx * u + ky * v) + ph) * amp;
      h[y * size + x] = sum;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const strength = 1.1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * @param {THREE.Object3D} parent
 * @param {{ y: number, minX: number, maxX: number, minZ: number, maxZ: number, colour: number, sun: number, sunDir: number[], distortion?: number, fog?: boolean, size?: number }} o
 * @returns {{ mesh: THREE.Mesh, update: (dt: number) => void, setEnabled: (on: boolean) => void } | null}
 */
export function createWater(parent, o) {
  const normals = waveNormals();
  if (!normals) return null;
  const w = o.maxX - o.minX;
  const d = o.maxZ - o.minZ;
  const geo = new THREE.PlaneGeometry(w, d);
  const water = new Water(geo, {
    // The reflection is rippled and distorted, so a smaller mirror looks the same.
    textureWidth: o.size ?? 512,
    textureHeight: o.size ?? 512,
    waterNormals: normals,
    sunDirection: new THREE.Vector3(...o.sunDir).normalize(),
    sunColor: o.sun,
    waterColor: o.colour,
    distortionScale: o.distortion ?? 2.2,
    fog: o.fog ?? true,
    alpha: 1,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set((o.minX + o.maxX) / 2, o.y, (o.minZ + o.maxZ) / 2);
  water.material.uniforms.size.value = o.waveScale ?? 1.2; // wave size (bigger = finer ripples)
  water.name = 'thames';
  // Performance: the mirror re-renders the whole scene. Refresh it every third
  // frame (the ripples hide the lag) instead of every frame.
  {
    const mirror = water.onBeforeRender;
    let frame = 0;
    water.onBeforeRender = function (...args) {
      if (frame++ % 3 === 0) mirror.apply(this, args);
    };
  }
  water.userData.isWater = true;
  parent.add(water);
  return {
    mesh: water,
    update(dt) {
      water.material.uniforms.time.value += dt * 0.6;
    },
    setEnabled(on) {
      water.visible = on;
    },
  };
}

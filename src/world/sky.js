// Today's sky (round-2 item 19): a physically based atmosphere (three's Sky
// shader) with the sun where the shadow-casting light is, a slow layer of
// fair-weather cloud, and an environment map made from the same sky so glass,
// water and metal reflect what you see.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

const SKY = { turbidity: 4.5, rayleigh: 1.25, mieCoefficient: 0.0035, mieDirectionalG: 0.84 };

/** The Sky shader is physically bright (tuned for exposure ~0.5): scale it to our grade. */
const SKY_GAIN = 0.32;

function makeSky(sunDir, gain = SKY_GAIN) {
  const sky = new Sky();
  sky.material = sky.material.clone();
  sky.material.fragmentShader = sky.material.fragmentShader.replace(
    'gl_FragColor = vec4( texColor, 1.0 );',
    `gl_FragColor = vec4( texColor * ${gain.toFixed(3)}, 1.0 );`,
  );
  sky.scale.setScalar(1000);
  const u = sky.material.uniforms;
  for (const [k, v] of Object.entries(SKY)) u[k].value = v;
  u.sunPosition.value.copy(sunDir);
  sky.name = 'sky';
  return sky;
}

/** Soft fair-weather cloud: fractal value noise painted on a canvas. */
function cloudTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  // Tileable value noise, a few octaves.
  const grid = (n, seed) => {
    const a = new Float32Array(n * n);
    let s = seed;
    for (let i = 0; i < a.length; i++) a[i] = (s = (s * 16807) % 2147483647) / 2147483647;
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const fx = x - xi, fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (i, j) => a[((((j % n) + n) % n) * n) + (((i % n) + n) % n)];
      const top = at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx;
      const bot = at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx;
      return top * (1 - sy) + bot * sy;
    };
  };
  const octaves = [[4, 0.5, 11], [8, 0.25, 23], [16, 0.15, 37], [32, 0.1, 51]].map(([n, w, s]) => ({ n, w, f: grid(n, s) }));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const o of octaves) v += o.f((x / size) * o.n, (y / size) * o.n) * o.w;
      const a = Math.max(0, Math.min(1, (v - 0.5) / 0.22));
      const i = (y * size + x) * 4;
      const shade = 235 + v * 20;
      img.data[i] = shade;
      img.data[i + 1] = shade;
      img.data[i + 2] = shade + 6;
      img.data[i + 3] = a * a * 255 * 0.85;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer | null} renderer (null in tests: no env map)
 * @param {THREE.Vector3} sunPosition the sun light's position (direction is what matters)
 */
export function createPresentSky(scene, renderer, sunPosition) {
  const sunDir = sunPosition.clone().normalize();
  scene.add(makeSky(sunDir));
  scene.background = null;

  const tex = cloudTexture();
  tex.repeat.set(3, 3);
  const clouds = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: 0xffffff }),
  );
  clouds.rotation.x = Math.PI / 2; // facing down
  clouds.position.y = 160;
  clouds.renderOrder = -1;
  clouds.name = 'clouds';
  scene.add(clouds);

  let environment = null;
  if (renderer) {
    const envScene = new THREE.Scene();
    envScene.add(makeSky(sunDir, SKY_GAIN * 0.8));
    const pmrem = new THREE.PMREMGenerator(renderer);
    environment = pmrem.fromScene(envScene, 0.01).texture;
    pmrem.dispose();
  }
  return {
    environment,
    update(dt) {
      tex.offset.x += dt * 0.0016;
      tex.offset.y += dt * 0.0006;
    },
  };
}

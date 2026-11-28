// Soft vapour in the 1926 air: fog banks drifting across the wharf and over the
// river, smoke rising from the chimneys, and breath puffing from everyone near
// the camera on a cold morning. One instanced mesh of camera-facing soft
// sprites (one draw call), textured by a cloud puff painted at runtime — no
// files needed. Sprites fade out at the ground and right in front of the
// camera, so they never show a hard edge where they meet the street or the lens.
import * as THREE from 'three';
import { GAS_LAMPS, LAMP_HEIGHT, MAP, QUAY } from './layout.js';

const MAX = 1400;
const WIND = { x: 0.42, z: 0.12 }; // m/s, off the river towards the east

/** A soft, lumpy cloud puff (white, alpha only), painted on a canvas. */
export function puffTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const h = size / 2;
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * h * 0.42;
    const x = h + Math.cos(a) * d;
    const y = h + Math.sin(a) * d;
    const r = h * (0.25 + rnd() * 0.35);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(255,255,255,${0.18 + rnd() * 0.12})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  // Keep it round and soft at the edges.
  g.globalCompositeOperation = 'destination-in';
  const mask = g.createRadialGradient(h, h, 0, h, h, h);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.55, 'rgba(0,0,0,0.75)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = mask;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/**
 * Opacity envelope of a puff over its life (0..1 in, 0..1 out): quick fade
 * in, long fade out. Pure, for tests.
 * @param {number} k age / life
 * @param {number} [rise] fraction of the life spent fading in
 */
export function envelope(k, rise = 0.18) {
  if (k <= 0 || k >= 1) return 0;
  if (k < rise) return k / rise;
  const u = (k - rise) / (1 - rise);
  return (1 - u) * (1 - u) * (1 + 2 * u) * 1; // smooth fall (1 → 0)
}

const VERT = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iData;   // size, alpha, rotation, floor height
  attribute vec4 iColor;  // rgb, fog scale
  varying vec2 vUv;
  varying float vAlpha;
  varying vec3 vColor;
  varying float vAbove;
  varying float vDepth;
  varying float vFogScale;
  void main() {
    vUv = uv;
    vAlpha = iData.y;
    vColor = iColor.rgb;
    vFogScale = iColor.a;
    float c = cos(iData.z), s = sin(iData.z);
    vec2 o = mat2(c, s, -s, c) * position.xy * iData.x;
    vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);
    mvPosition.xy += o;
    // World height of this corner: camera right/up are the rows of the view matrix.
    float upY = viewMatrix[1][1];
    float rightY = viewMatrix[1][0];
    vAbove = iPos.y + rightY * o.x + upY * o.y - iData.w;
    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec2 vUv;
  varying float vAlpha;
  varying vec3 vColor;
  varying float vAbove;
  varying float vDepth;
  varying float vFogScale;
  void main() {
    float a = texture2D(map, vUv).a * vAlpha;
    a *= smoothstep(0.0, 0.9, vAbove);        // no hard line on the ground
    a *= smoothstep(0.4, 2.6, vDepth);        // walk through it, never a sprite in the lens
    if (a < 0.002) discard;
    float f = vFogScale * fogDensity * vDepth;
    float fog = 1.0 - exp(-f * f);
    gl_FragColor = vec4(mix(vColor, fogColor, fog), a);
  }
`;

/**
 * @param {THREE.Object3D} parent
 * @param {{ chimneys: number[][], fog: THREE.FogExp2 }} o chimney tops [x, y, z]; the scene's fog (read every frame)
 */
export function createVapour(parent, o) {
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const pos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const data = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', pos);
  geo.setAttribute('iData', data);
  geo.setAttribute('iColor', col);
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: puffTexture() },
      fogColor: { value: o.fog.color },
      fogDensity: { value: o.fog.density },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2; // after the lamp haze and the water
  mesh.name = 'vapour';
  parent.add(mesh);

  const MIST = new THREE.Color(0x77818c);
  const RIVER_MIST = new THREE.Color(0x6a7783);
  const SMOKE = new THREE.Color(0x3c3f44);
  const BREATH = new THREE.Color(0x98a3ae);
  const LAMP = new THREE.Color(0xffb062);
  const tmp = new THREE.Color();

  /** @type {any[]} */
  const puffs = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Fog banks: long-lived, drifting with the wind, wrapped inside a box.
  const BANK = { minX: MAP.minX - 14, maxX: MAP.maxX + 14, minZ: QUAY.z - 30, maxZ: MAP.maxZ + 6 };
  for (let i = 0; i < 70; i++) {
    const x = BANK.minX + rnd() * (BANK.maxX - BANK.minX);
    const z = BANK.minZ + rnd() * (BANK.maxZ - BANK.minZ);
    const river = z < QUAY.z - 0.6;
    const floor = river ? QUAY.waterY : 0;
    puffs.push({
      bank: true, river, x, z,
      y: floor + 0.6 + rnd() * (river ? 1.6 : 2.4),
      floor,
      size: 6 + rnd() * 6,
      alpha: (river ? 0.14 : 0.085) * (0.6 + rnd() * 0.6),
      rot: rnd() * 6.28, spin: (rnd() - 0.5) * 0.05,
      speed: 0.6 + rnd() * 0.8,
      phase: rnd() * 100,
      colour: new THREE.Color(),
    });
  }
  const banks = puffs.length;

  // Chimneys: a puff every ~0.45 s from most of them.
  const stacks = o.chimneys.filter(() => rnd() < 0.75).map((c) => ({ x: c[0], y: c[1], z: c[2], t: rnd() * 0.5, far: Math.hypot(c[0], c[2]) > 30 }));

  function smoke(s) {
    puffs.push({
      x: s.x + (rnd() - 0.5) * 0.3, y: s.y, z: s.z + (rnd() - 0.5) * 0.3,
      vx: (rnd() - 0.5) * 0.15, vy: 0.55 + rnd() * 0.35, vz: (rnd() - 0.5) * 0.15,
      floor: -10, age: 0, life: (s.far ? 14 : 9) * (0.8 + rnd() * 0.4),
      size0: s.far ? 1.6 : 0.7, size1: (s.far ? 9 : 5.5) * (0.8 + rnd() * 0.4),
      alpha: s.far ? 0.3 : 0.26, rot: rnd() * 6.28, spin: (rnd() - 0.5) * 0.3,
      colour: SMOKE, fog: s.far ? 0.45 : 1, drag: 0.15, wind: 1,
    });
  }

  /** Breath: puffs from a mouth point, moving forward and spreading. */
  function breath(mx, my, mz, yaw, strength) {
    for (let i = 0; i < 4; i++) {
      const sp = (0.45 + rnd() * 0.3) * strength;
      puffs.push({
        x: mx, y: my, z: mz,
        vx: Math.sin(yaw) * sp + (rnd() - 0.5) * 0.1, vy: 0.06 + rnd() * 0.08, vz: Math.cos(yaw) * sp + (rnd() - 0.5) * 0.1,
        floor: -10, age: -i * 0.09, life: 1.7 + rnd() * 0.5,
        size0: 0.12, size1: 0.75 + rnd() * 0.3,
        alpha: 0.11 * strength, rot: rnd() * 6.28, spin: (rnd() - 0.5) * 1.2,
        colour: BREATH, fog: 1, drag: 1.6, wind: 0.35,
      });
    }
  }

  /** Breathers: { root, head (bone or null), next, scale } per character root. */
  const breathers = new Map();
  const headPos = new THREE.Vector3();
  function breathe(dt, root, cam, fast) {
    let b = breathers.get(root);
    if (!b) {
      b = { head: root.getObjectByName('Head') ?? null, next: rnd() * 3 };
      breathers.set(root, b);
    }
    b.next -= dt;
    if (b.next > 0) return;
    b.next = (fast ? 1.4 : 3.2) + rnd() * 1.4;
    if (!root.visible || puffs.length > MAX - 8) return;
    const yaw = root.rotation.y;
    if (b.head) b.head.getWorldPosition(headPos);
    else headPos.set(root.position.x, root.position.y + 1.5 * root.scale.y, root.position.z);
    if (headPos.distanceToSquared(cam) > 15 * 15) return;
    // The Head bone sits at the base of the skull: the mouth is a little up and forward.
    const s = root.scale.y;
    breath(headPos.x + Math.sin(yaw) * 0.13 * s, headPos.y + 0.06 * s, headPos.z + Math.cos(yaw) * 0.13 * s, yaw, fast ? 1.25 : 1);
  }

  function step(dt, camPos) {
    // Chimneys
    for (const s of stacks) {
      s.t -= dt;
      if (s.t <= 0 && puffs.length < MAX) {
        s.t = 0.45 + rnd() * 0.2;
        smoke(s);
      }
    }
    // Move everything
    for (let i = puffs.length - 1; i >= banks; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        puffs[i] = puffs[puffs.length - 1];
        puffs.pop();
        continue;
      }
      if (p.age < 0) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx = p.vx * k + WIND.x * p.wind * (1 - k);
      p.vz = p.vz * k + WIND.z * p.wind * (1 - k);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt;
    }
    for (let i = 0; i < banks; i++) {
      const p = puffs[i];
      p.phase += dt;
      p.x += WIND.x * p.speed * dt;
      p.z += WIND.z * p.speed * dt + Math.sin(p.phase * 0.21) * 0.05 * dt;
      p.rot += p.spin * dt;
      if (p.x > BANK.maxX) p.x -= BANK.maxX - BANK.minX;
      if (p.z > BANK.maxZ) p.z -= BANK.maxZ - BANK.minZ;
    }
  }

  function write() {
    const P = pos.array;
    const D = data.array;
    const C = col.array;
    let n = 0;
    for (const p of puffs) {
      if (n >= MAX) break;
      let size;
      let alpha;
      let c;
      if (p.bank) {
        size = p.size;
        // Slow breathing of each bank so the fog thickens and thins.
        alpha = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 0.17));
        // Mist near a gas lamp takes its warm light.
        let warm = 0;
        for (const [lx, lz] of GAS_LAMPS) {
          const d2 = (p.x - lx) ** 2 + (p.z - lz) ** 2 + (p.y - LAMP_HEIGHT) ** 2;
          warm += Math.exp(-d2 / 14);
        }
        c = tmp.copy(p.river ? RIVER_MIST : MIST).lerp(LAMP, Math.min(0.55, warm * 0.5));
      } else {
        if (p.age < 0) continue;
        const k = p.age / p.life;
        size = p.size0 + (p.size1 - p.size0) * Math.sqrt(k);
        alpha = p.alpha * envelope(k);
        c = p.colour;
      }
      P[n * 3] = p.x;
      P[n * 3 + 1] = p.y;
      P[n * 3 + 2] = p.z;
      D[n * 4] = size;
      D[n * 4 + 1] = alpha;
      D[n * 4 + 2] = p.rot;
      D[n * 4 + 3] = p.floor;
      C[n * 4] = c.r;
      C[n * 4 + 1] = c.g;
      C[n * 4 + 2] = c.b;
      C[n * 4 + 3] = p.fog ?? 1;
      n++;
    }
    geo.instanceCount = n;
    pos.needsUpdate = true;
    data.needsUpdate = true;
    col.needsUpdate = true;
  }

  // Let the chimneys smoke for a while before the first frame.
  for (let t = 0; t < 12; t += 0.1) step(0.1, null);
  write();

  return {
    mesh,
    /**
     * @param {number} dt
     * @param {THREE.Vector3} camPos
     * @param {Array<{ root: THREE.Object3D, fast?: boolean }>} people characters who breathe
     */
    update(dt, camPos, people = []) {
      mat.uniforms.fogDensity.value = o.fog.density;
      for (const who of people) breathe(dt, who.root, camPos, who.fast);
      step(dt, camPos);
      write();
    },
    setEnabled(on) {
      mesh.visible = on;
    },
    /** Debug: how many sprites are live. */
    get count() {
      return geo.instanceCount;
    },
  };
}

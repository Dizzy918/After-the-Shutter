// Time-travel shatter (igloo.inc-style crystalline transition).
// The last frame of the world you are leaving is frozen onto ~300 glass shards
// that exactly cover the screen; they crack along glowing edges, then tumble
// towards the viewer and fly apart, catching the light, revealing the next era.
// One draw call; only drawn while a trip is playing.
//
//   shatter.capture()            copy the frame that is about to be shown
//   shatter.play({ delay, ... }) start the animation (needs a capture first)
//   shatter.update(dt); shatter.render(renderer)   every frame (main.js)
import * as THREE from 'three';

const COLS = 16;
const ROWS = 9;
const DIST = 10;
const FOV = 50;

const VERT = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec4 aRand;
  attribute vec3 aBary;
  uniform float uFly;
  uniform vec2 uView;
  varying vec2 vUv;
  varying vec3 vBary;
  varying float vNz;
  varying float vT;

  vec3 rotate(vec3 v, vec3 axis, float a) {
    float c = cos(a), s = sin(a);
    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
  }

  void main() {
    // Shards near the middle go first, the edges follow (a burst from the centre).
    // position / aCenter are in a unit square (-0.5..0.5); uView scales them to fill the screen.
    vec3 P = vec3(position.xy * uView, 0.0);
    vec3 C = vec3(aCenter.xy * uView, 0.0);
    float lag = length(aCenter.xy) * 0.75 + aRand.x * 0.18;
    float t = clamp((uFly - lag) / (1.0 - lag * 0.6), 0.0, 1.0);
    vec3 axis = normalize(vec3(aRand.y - 0.5, aRand.z - 0.5, 0.35));
    float ang = t * (1.5 + aRand.w * 4.0);
    vec3 local = rotate(P - C, axis, ang);
    vec2 out2 = normalize(aCenter.xy + (aRand.yz - 0.5) * 0.4 + 1e-4);
    vec3 p = C + local
      + vec3(out2 * t * t * (5.0 + aRand.w * 9.0), t * (3.0 + aRand.x * 7.0) + t * t * 2.0);
    vNz = rotate(vec3(0.0, 0.0, 1.0), axis, ang).z;
    vUv = position.xy + 0.5;
    vBary = aBary;
    vT = t;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uSnap;
  uniform float uCrack;
  uniform float uSepia;
  uniform vec3 uEdge;
  varying vec2 vUv;
  varying vec3 vBary;
  varying float vNz;
  varying float vT;

  void main() {
    vec3 c = texture2D(uSnap, vUv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(c, vec3(l * 1.07, l * 0.9, l * 0.68), uSepia);
    // Glass: darker as a shard turns away, a bright glint at grazing angles.
    float facing = abs(vNz);
    c *= 0.6 + 0.4 * facing;
    c += pow(1.0 - facing, 3.0) * 0.55 * uEdge;
    // Cracks: thin glowing lines along every shard edge.
    float edge = min(min(vBary.x, vBary.y), vBary.z);
    // Hairline cracks (screen-space width, so they stay thin on big shards).
    float w = fwidth(edge) * 1.3;
    float line = 1.0 - smoothstep(0.0, w, edge);
    c += line * uEdge * (uCrack * 0.75 + vT * 0.5);
    float a = 1.0 - smoothstep(0.7, 1.0, vT);
    gl_FragColor = vec4(c, a);
  }
`;

function shardGeometry(seed = 7) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // Jittered grid of points over a unit square (-0.5..0.5); borders stay straight.
  const pts = [];
  for (let j = 0; j <= ROWS; j++) {
    for (let i = 0; i <= COLS; i++) {
      const edgeX = i === 0 || i === COLS;
      const edgeY = j === 0 || j === ROWS;
      const jx = edgeX ? 0 : (rand() - 0.5) * 0.7;
      const jy = edgeY ? 0 : (rand() - 0.5) * 0.7;
      pts.push([(i + jx) / COLS - 0.5, (j + jy) / ROWS - 0.5]);
    }
  }
  const at = (i, j) => pts[j * (COLS + 1) + i];
  const tris = [];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (rand() < 0.5) tris.push([a, b, c], [a, c, d]);
      else tris.push([a, b, d], [b, c, d]);
    }
  }
  const n = tris.length * 3;
  const pos = new Float32Array(n * 3);
  const center = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 4);
  const bary = new Float32Array(n * 3);
  tris.forEach((t, k) => {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
    const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    const r = [rand(), rand(), rand(), rand()];
    for (let v = 0; v < 3; v++) {
      const i = k * 3 + v;
      pos.set([t[v][0], t[v][1], 0], i * 3);
      center.set([cx, cy, 0], i * 3);
      rnd.set(r, i * 4);
      bary.set([v === 0 ? 1 : 0, v === 1 ? 1 : 0, v === 2 ? 1 : 0], i * 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCenter', new THREE.BufferAttribute(center, 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
  return g;
}

export function createShatter() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const uniforms = {
    uSnap: { value: null },
    uFly: { value: 0 },
    uCrack: { value: 0 },
    uSepia: { value: 0 },
    uView: { value: new THREE.Vector2(1, 1) },
    uEdge: { value: new THREE.Color(0xffe2b0) },
  };
  const mesh = new THREE.Mesh(shardGeometry(), new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  mesh.frustumCulled = false;
  mesh.position.z = -DIST;
  scene.add(mesh);

  /** @type {THREE.FramebufferTexture | null} */
  let snap = null;
  let wantCapture = false;
  let captured = false;
  let active = false;
  let time = 0;
  let opts = { delay: 0, crack: 0.15, fly: 0.85, sepia: 0 };

  return {
    get active() {
      return active;
    },
    /** Copy the next frame that main.js renders (the world you are leaving). */
    capture() {
      wantCapture = true;
    },
    /**
     * Start the shards (ignored if nothing was captured, e.g. the arrest fade).
     * @param {{ delay?: number, crack?: number, fly?: number, sepia?: number }} [o] seconds; sepia 0..1
     */
    play(o = {}) {
      if (!captured && !wantCapture) return;
      opts = { delay: 0, crack: 0.15, fly: 0.85, sepia: 0, ...o };
      time = 0;
      active = true;
      uniforms.uFly.value = 0;
      uniforms.uCrack.value = 0;
      uniforms.uSepia.value = opts.sepia;
    },
    stop() {
      active = false;
      captured = false;
    },
    update(dt) {
      if (!active) return;
      time += dt;
      const t = time - opts.delay;
      uniforms.uCrack.value = Math.max(0, Math.min(1, t / Math.max(0.01, opts.crack)));
      uniforms.uFly.value = Math.max(0, Math.min(1, (t - opts.crack) / opts.fly));
      if (uniforms.uFly.value >= 1) {
        active = false;
        captured = false;
      }
    },
    /**
     * Call right after the world has been drawn to the canvas.
     * @param {THREE.WebGLRenderer} renderer
     */
    render(renderer) {
      if (wantCapture) {
        wantCapture = false;
        const size = renderer.getDrawingBufferSize(new THREE.Vector2());
        if (!snap || snap.image.width !== size.x || snap.image.height !== size.y) {
          snap?.dispose();
          snap = new THREE.FramebufferTexture(size.x, size.y);
        }
        renderer.setRenderTarget(null);
        renderer.copyFramebufferToTexture(snap);
        uniforms.uSnap.value = snap;
        captured = true;
        return; // the captured frame itself is already on screen
      }
      if (!active || !captured) return;
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      camera.aspect = size.x / size.y;
      camera.updateProjectionMatrix();
      const h = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      uniforms.uView.value.set(h * camera.aspect, h);
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
  };
}

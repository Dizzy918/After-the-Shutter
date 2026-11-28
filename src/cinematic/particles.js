// A field of glowing points that morphs from one shape to the next, drifts
// like dust, can flap (butterfly) and can blow apart like ash.
import * as THREE from 'three';

const VERT = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aRand; // delay, size, phase, tint
  uniform float uMorph;
  uniform float uTime;
  uniform float uScatter;
  uniform float uFlap;
  uniform float uDrift;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vTint;
  varying float vFade;

  void main() {
    float d = aRand.x * 0.45;
    float m = smoothstep(d, d + 0.55, uMorph);
    vec3 p = mix(aFrom, aTo, m);
    // Mid-morph, points swirl a little (they travel along an arc, not a line).
    float swirl = sin(m * 3.14159) * (0.6 + aRand.z);
    p.xy += vec2(-p.y, p.x) * swirl * 0.12;
    p.z += swirl * (aRand.w - 0.5) * 1.5;

    // Dust drift.
    float ph = aRand.z * 6.2831;
    p += vec3(sin(uTime * 0.6 + ph + p.y), cos(uTime * 0.5 + ph * 1.3 + p.x), sin(uTime * 0.4 + ph)) * (0.025 + uDrift * 0.22);

    // Butterfly wing beat: wings fold towards the viewer around x = 0.
    float beat = (sin(uTime * 5.0) * 0.5 + 0.5) * uFlap;
    p.z += abs(p.x) * beat * 0.9;
    p.x *= 1.0 - beat * 0.35;

    // Blow apart like ash: outwards, up and away.
    vec3 dir = normalize(p + (aRand.xyz - 0.5) * 1.5 + vec3(0.0, 0.0, 0.001));
    float s = uScatter * uScatter;
    p += dir * s * (4.0 + aRand.y * 10.0) + vec3(0.0, s * (1.0 + aRand.w * 3.0), s * 2.0);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.75 + 0.25 * sin(uTime * (1.5 + aRand.y * 3.0) + ph);
    gl_PointSize = uSize * (0.45 + aRand.y) * uPixelRatio * twinkle * (10.0 / -mv.z);
    vTint = aRand.w;
    vFade = 1.0 - uScatter * 0.85;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uWarm;
  uniform vec3 uCold;
  uniform float uAlpha;
  varying float vTint;
  varying float vFade;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    a *= a;
    vec3 col = mix(uWarm, uCold, smoothstep(0.55, 1.0, vTint));
    gl_FragColor = vec4(col * (0.6 + a), a * uAlpha * vFade);
  }
`;

export class ParticleField {
  /** @param {number} count @param {Float32Array} start */
  constructor(count, start) {
    this.count = count;
    const geo = new THREE.BufferGeometry();
    const rand = new Float32Array(count * 4);
    for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    this.from = new THREE.BufferAttribute(start.slice(), 3);
    this.to = new THREE.BufferAttribute(start.slice(), 3);
    geo.setAttribute('position', new THREE.BufferAttribute(start.slice(), 3)); // for bounds only
    geo.setAttribute('aFrom', this.from);
    geo.setAttribute('aTo', this.to);
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
    this.uniforms = {
      uMorph: { value: 1 },
      uTime: { value: 0 },
      uScatter: { value: 0 },
      uFlap: { value: 0 },
      uDrift: { value: 1 },
      uSize: { value: 5.5 },
      uPixelRatio: { value: 1 },
      uAlpha: { value: 0 },
      uWarm: { value: new THREE.Color(0xffc987) },
      uCold: { value: new THREE.Color(0xcfe2ff) },
    };
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.morphSpeed = 1;
  }

  /**
   * Start morphing to a new shape over `seconds` (points keep their place in the order).
   * @param {Float32Array} target
   */
  morphTo(target, seconds = 2) {
    // Whatever was the target becomes the start (a finished or nearly finished morph).
    this.from.array.set(this.to.array);
    this.to.array.set(target);
    this.from.needsUpdate = true;
    this.to.needsUpdate = true;
    this.uniforms.uMorph.value = 0;
    this.morphSpeed = 1 / Math.max(0.05, seconds);
  }

  update(dt) {
    const u = this.uniforms;
    u.uTime.value += dt;
    u.uMorph.value = Math.min(1, u.uMorph.value + dt * this.morphSpeed);
  }

  dispose() {
    this.points.geometry.dispose();
    /** @type {THREE.Material} */ (this.points.material).dispose();
  }
}

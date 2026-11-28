// Screen effects. Phase 2: the white travel/shutter flash as a DOM overlay,
// driven by the state machine (opacity set every frame, so it never gets stuck).
// Phase 6: the post-processing pass (grade, vignette, grain, radial tear), below.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';

/**
 * Ambient occlusion (contact shadows in corners, under benches and feet).
 * The normal/depth pass skips see-through things — fog sprites, lamp haze,
 * labels, the sky, alpha-tested leaf cards (drawn as solid quads there) — so
 * they don't cast AO halos.
 */
class AOPass extends GTAOPass {
  _overrideVisibility() {
    super._overrideVisibility();
    const cache = this._visibilityCache;
    this.scene.traverse((o) => {
      const m = o.material;
      if (!o.visible || !(o.isMesh || o.isSprite)) return;
      if (o.isSprite || (m && (m.transparent || m.alphaTest > 0 || m.depthWrite === false || m.blending === THREE.AdditiveBlending))) {
        o.visible = false;
        cache.push(o);
      }
    });
  }
}

/** @param {HTMLElement} ui */
export function createFlash(ui) {
  const el = document.createElement('div');
  el.className = 'flash';
  ui.appendChild(el);
  let current = -1;
  let currentColour = '';
  return {
    /**
     * @param {number} alpha 0..1
     * @param {string} [colour] white for travel/shutter, black for the arrest fade
     */
    set(alpha, colour = '#fffdf6') {
      const a = Math.max(0, Math.min(1, alpha));
      if (colour !== currentColour) {
        currentColour = colour;
        el.style.background = colour;
      }
      if (Math.abs(a - current) < 0.002) return;
      current = a;
      el.style.opacity = a.toFixed(3);
      el.style.display = a > 0 ? 'block' : 'none';
    },
  };
}

// ---------------------------------------------------------------------------
// Post-processing (GAME_DESIGN §2 mood): one cheap full-screen pass after tone
// mapping: saturation + tint (cold, faded 1926 / clean present), vignette,
// film grain, and a radial "tear" used during time travel.

/** Per-world grade. */
export const GRADES = {
  // No AO in 1926: in the dark fog it barely shows, it costs a second full scene render,
  // and its halos read as dark blotches around people and props.
  past: { ao: 0, bloom: [0.85, 0.55, 0.62], exposure: 1.45, sat: 0.66, tint: [1.05, 0.98, 0.88], lift: 0.025, vignette: 0.5, grain: 0.07 },
  present: { ao: 0.9, bloom: [0.22, 0.4, 0.92], exposure: 0.9, sat: 0.94, tint: [1.02, 1.0, 0.97], lift: 0.01, vignette: 0.26, grain: 0.02 },
};

/**
 * Before bloom: a plain copy that also zeroes NaN and clamps extreme HDR values.
 * On AMD Radeon (Linux, ANGLE/GL) bloom reading the multisampled scene buffer
 * straight after the render turned the whole 1926 view black; with this pass
 * in between it renders correctly, and a stray bad pixel can never be blurred
 * by bloom across the frame on other GPUs either.
 */
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // NaN fails every comparison, so this zeroes it; Inf and huge values are clamped.
      c.rgb = vec3(c.r >= 0.0 ? c.r : 0.0, c.g >= 0.0 ? c.g : 0.0, c.b >= 0.0 ? c.b : 0.0);
      c.rgb = min(c.rgb, vec3(64.0));
      c.a = c.a >= 0.0 ? min(c.a, 1.0) : 1.0;
      gl_FragColor = c;
    }`,
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSat: { value: 1 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uLift: { value: 0 },
    uVignette: { value: 0 },
    uGrain: { value: 0 },
    uTear: { value: 0 },
    uAberr: { value: 0 },
    uSepia: { value: 0 },
    uRadial: { value: 0 },
    uExpose: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uSat, uLift, uVignette, uGrain, uTear, uAspect, uAberr, uSepia, uRadial, uExpose;
    uniform vec3 uTint;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 ca = vec2(c.x * uAspect, c.y);
      float r = length(ca);
      vec2 uv = vUv;
      if (uTear > 0.001) {
        // Pull towards the centre and ripple outwards: the "tear" in time.
        float ripple = sin(r * 38.0 - uTime * 18.0) * 0.012 * uTear;
        uv = 0.5 + c * (1.0 - 0.28 * uTear * smoothstep(0.0, 0.9, r)) + normalize(c + 1e-5) * ripple;
      }
      // Colour fringes (time travel): red and blue pulled apart radially.
      vec2 ab = (uv - 0.5) * uAberr * 4.0;
      vec3 col = uAberr > 0.0001
        ? vec3(texture2D(tDiffuse, uv + ab).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ab).b)
        : texture2D(tDiffuse, uv).rgb;
      // Radial smear towards the centre (the rush of travel).
      if (uRadial > 0.001) {
        vec3 acc = col;
        for (int i = 1; i < 10; i++) acc += texture2D(tDiffuse, 0.5 + (uv - 0.5) * (1.0 - float(i) * 0.022 * uRadial)).rgb;
        col = acc / 10.0;
      }
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat) * uTint + uLift;
      // A photograph: sepia, then over-exposed towards white.
      col = mix(col, vec3(l * 1.08 + 0.04, l * 0.9 + 0.02, l * 0.66), uSepia);
      col = 1.0 - (1.0 - col) * (1.0 - uExpose);
      col *= 1.0 - uVignette * smoothstep(0.32, 0.95, r);
      col += (hash(vUv * 731.0 + fract(uTime * 7.31)) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Camera} camera
 */
export function createPost(renderer, camera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const renderPass = new RenderPass(new THREE.Scene(), camera);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(renderPass);
  const ao = new AOPass(new THREE.Scene(), camera, size.x, size.y);
  ao.output = GTAOPass.OUTPUT.Default;
  ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
  composer.addPass(ao);
  let aoAllowed = true;
  // A warm, slowly pulsing outline on what you can use (gameplay/highlight.js).
  const outline = new OutlinePass(new THREE.Vector2(size.x, size.y), new THREE.Scene(), camera);
  outline.edgeStrength = 2.6;
  outline.edgeGlow = 0.35;
  outline.edgeThickness = 1.3;
  outline.pulsePeriod = 2.2;
  outline.visibleEdgeColor.set(0xffe2a8);
  outline.hiddenEdgeColor.set(0x8a6830);
  outline.enabled = false;
  // Performance: OutlinePass draws the whole scene a second time into a depth
  // buffer only to colour hidden edges differently. Skip that pass (the buffer
  // stays cleared to "far", so every outline counts as visible): one full scene
  // render saved on every frame something usable is near.
  {
    const render = outline.render.bind(outline);
    outline.render = (renderer, ...rest) => {
      const draw = renderer.render;
      renderer.render = function (scene, cam) {
        if (scene.overrideMaterial === outline.depthMaterial) return undefined;
        return draw.call(this, scene, cam);
      };
      try {
        return render(renderer, ...rest);
      } finally {
        renderer.render = draw;
      }
    };
  }
  composer.addPass(outline);
  const sanitize = new ShaderPass(SanitizeShader);
  composer.addPass(sanitize);
  // Bloom in linear HDR, before tone mapping: only really bright things glow (lamps, windows, sun glints).
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.8, 0.5, 0.7);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(grade);
  const u = grade.uniforms;
  let enabled = true;

  return {
    /** @param {'past' | 'present'} name */
    setWorld(name) {
      const g = GRADES[name] ?? GRADES.present;
      renderer.toneMappingExposure = g.exposure;
      [bloom.strength, bloom.radius, bloom.threshold] = g.bloom ?? [0, 0, 1];
      bloom.enabled = bloom.strength > 0;
      ao.blendIntensity = g.ao ?? 0;
      ao.enabled = aoAllowed && ao.blendIntensity > 0;
      u.uSat.value = g.sat;
      u.uTint.value.set(...g.tint);
      u.uLift.value = g.lift;
      u.uVignette.value = g.vignette;
      u.uGrain.value = g.grain;
    },
    /** 0..1 radial distortion (time travel). */
    setTear(v) {
      u.uTear.value = Math.max(0, Math.min(1, v));
    },
    /** Time-travel look (world/travelFx.js); pass null to clear. */
    setTravel(fx) {
      u.uTear.value = fx ? Math.max(0, Math.min(1, fx.tear)) : 0;
      u.uAberr.value = fx?.aberr ?? 0;
      u.uSepia.value = fx?.sepia ?? 0;
      u.uRadial.value = fx?.radial ?? 0;
      u.uExpose.value = fx?.expose ?? 0;
    },
    /** Outline these objects (empty = none). */
    setOutline(objects) {
      outline.selectedObjects = objects;
      outline.enabled = objects.length > 0;
    },
    /** Quality step-down: ambient occlusion off (it renders the scene a second time). */
    setAO(on) {
      aoAllowed = on;
      ao.enabled = on && ao.blendIntensity > 0;
    },
    /** Low-quality mode: render straight to the canvas. */
    setEnabled(on) {
      enabled = on;
    },
    get enabled() {
      return enabled;
    },
    /** Debug console access to the individual passes. */
    passes: { renderPass, ao, outline, sanitize, bloom, grade },
    setSize(w, h) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      u.uAspect.value = w / h;
    },
    render(scene, cam, time) {
      if (!enabled) {
        renderer.render(scene, cam);
        return;
      }
      renderPass.scene = scene;
      renderPass.camera = cam;
      ao.scene = scene;
      ao.camera = cam;
      outline.renderScene = scene;
      outline.renderCamera = cam;
      u.uTime.value = time;
      composer.render();
    },
  };
}

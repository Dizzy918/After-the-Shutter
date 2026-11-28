// The photographer's ground glass (round-2 item 23): a small live view from
// the tripod's lens in the top-right corner, so you can see whether you (or
// the thing you set off) will be in the 1926 photograph. Shown when you are
// near the camera and in the last seconds before the flash. The view is a
// small render target, drawn into the corner after post-processing through a
// sepia + vignette + grain shader (like the developed photo); the frame and
// label are DOM on top.
import * as THREE from 'three';
import { aimAtLens, PHOTO_FOV } from './photo.js';
import { t } from '../core/text.js';

const NEAR = 7; // metres from the tripod
const LAST = 10; // seconds before the flash
const MARGIN = 16;

/**
 * Should the viewfinder show? Pure, for tests.
 * @param {{ state: string, distance: number, timeLeft: number | null }} s
 */
export function viewfinderWanted({ state, distance, timeLeft }) {
  if (state !== 'PAST') return false;
  return distance < NEAR || (timeLeft != null && timeLeft <= LAST);
}

/** @param {any} game needs renderer, worlds.past, player, machine, timeLeft */
export function createViewfinder(game, uiRoot) {
  const cam = new THREE.PerspectiveCamera(PHOTO_FOV, 4 / 3, 0.1, 300);
  const target = new THREE.WebGLRenderTarget(4, 3, { type: THREE.HalfFloatType, samples: 2 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tView: { value: target.texture }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tView;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tView, vUv).rgb;
        float lum = dot(c, vec3(0.3, 0.59, 0.11)) * 1.5;
        float n = fract(sin(dot(vUv * 512.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        lum *= 1.0 + n * 0.12;
        lum *= 1.0 - pow(length(vUv - 0.5) * 1.35, 2.2) * 0.8;
        gl_FragColor = vec4(lum * vec3(1.07, 0.88, 0.64), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  }));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera();
  const el = document.createElement('div');
  el.className = 'viewfinder';
  el.innerHTML = '<i></i><i></i><i></i><i></i><span class="vf-label"></span>';
  uiRoot.appendChild(el);
  const label = el.querySelector('.vf-label');
  const size = new THREE.Vector2();
  let vis = 0;

  function rect() {
    game.renderer.getSize(size);
    const w = size.x < 700 ? 150 : 236;
    return { x: size.x - MARGIN - w, y: size.y - MARGIN - (w * 3) / 4, w, h: (w * 3) / 4 };
  }

  let frameNo = 0;
  return {
    /** Call after the main frame was drawn. */
    render(dt) {
      const tripod = game.worlds.past.dynamic.tripod.group;
      const p = game.player.position;
      const want = viewfinderWanted({
        state: game.machine.name,
        distance: Math.hypot(p.x - tripod.position.x, p.z - tripod.position.z),
        timeLeft: game.timeLeft ?? null,
      });
      vis = Math.max(0, Math.min(1, vis + (want ? dt : -dt) * 4));
      el.style.opacity = String(vis);
      if (vis <= 0.02) return;
      label.textContent = t('hud.viewfinder');
      const r = rect();
      el.style.width = `${r.w}px`;
      el.style.height = `${r.h}px`;
      const { renderer } = game;
      const { scene } = game.worlds.past;
      const hidden = [];
      const pr = renderer.getPixelRatio();
      const resized = target.width !== Math.round(r.w * pr);
      if (resized) target.setSize(Math.round(r.w * pr), Math.round(r.h * pr));
      // Performance: the little preview only needs ~20 fps, and it reuses the
      // shadow map the main view just drew instead of rendering shadows again.
      frameNo = (frameNo + 1) % 3;
      if (frameNo === 0 || resized) {
        aimAtLens(cam, game.worlds.past.dynamic.tripod.lens);
        scene.traverse((o) => {
          if (o.userData.isLabel && o.visible) {
            o.visible = false;
            hidden.push(o);
          }
        });
        const shadowAuto = renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(target);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        renderer.shadowMap.autoUpdate = shadowAuto;
      }
      quad.material.uniforms.uTime.value = (quad.material.uniforms.uTime.value + 0.37) % 100;
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(r.x, r.y, r.w, r.h);
      renderer.setViewport(r.x, r.y, r.w, r.h);
      renderer.render(quadScene, quadCam);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, size.x, size.y);
      renderer.autoClear = autoClear;
      for (const o of hidden) o.visible = true;
    },
    hide() {
      vis = 0;
      el.style.opacity = '0';
    },
  };
}

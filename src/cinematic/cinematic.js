// The intro and outro cinematics, in the spirit of igloo.inc: a dark stage,
// thousands of glowing points morphing between shapes, decoding type.
//
// Intro (on load):  1926 dust → a butterfly → a camera shutter → it snaps shut
//                   → white flash → the title screen.
// Outro (Credits):  dust → the title in particles → a butterfly while the
//                   credits decode → it blows away like ash → the title screen.
//
// Self-contained: its own scene and camera. While it plays, main.js renders it
// instead of the game, and the game's interface is hidden (body.cine-active).
// Click or any key skips to the end. Words come from data/text.json via t().
import * as THREE from 'three';
import './cinematic.css';
import { t } from '../core/text.js';
import { ParticleField } from './particles.js';
import { dust, butterfly, iris, textShape } from './shapes.js';
import { scrambleIn } from './scramble.js';

const COUNT = 16000;
const ease = (x) => x * x * (3 - 2 * x);

/**
 * @param {HTMLElement} ui interface root
 * @param {{ sfx?: (name: string) => void }} [hooks]
 */
export function createCinematic(ui, hooks = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 11);
  const field = new ParticleField(COUNT, dust(COUNT));
  scene.add(field.points);

  const el = document.createElement('div');
  el.className = 'cine hidden';
  el.innerHTML = `
    <div class="cine-vignette"></div>
    <div class="cine-lines"><div class="cine-line small"></div><div class="cine-line big"></div></div>
    <div class="cine-credits"></div>
    <div class="cine-skip"></div>
    <div class="cine-flash"></div>`;
  ui.appendChild(el);
  const [lineSmall, lineBig] = /** @type {NodeListOf<HTMLElement>} */ (el.querySelectorAll('.cine-line'));
  const credits = /** @type {HTMLElement} */ (el.querySelector('.cine-credits'));
  const skipHint = /** @type {HTMLElement} */ (el.querySelector('.cine-skip'));
  const flash = /** @type {HTMLElement} */ (el.querySelector('.cine-flash'));

  /** @type {{ at: number, run: () => void }[]} */
  let cues = [];
  /** Smooth uniform tweens: { key, from, to, at, dur }. */
  let tweens = [];
  let time = 0;
  let active = false;
  let skipAt = Infinity;
  let endAt = Infinity;
  let onDone = null;
  let cancels = [];

  const u = field.uniforms;
  function tween(key, to, at, dur) {
    tweens.push({ key, to, at, dur, from: null });
  }
  function say(target, text, seconds) {
    cancels.push(scrambleIn(target, text, seconds));
    target.classList.add('in');
  }

  function begin(list, done) {
    for (const c of cancels) c();
    cancels = [];
    cues = list.sort((a, b) => a.at - b.at);
    tweens = [];
    time = 0;
    active = true;
    onDone = done ?? null;
    lineSmall.textContent = '';
    lineBig.textContent = '';
    lineSmall.classList.remove('in');
    lineBig.classList.remove('in');
    credits.replaceChildren();
    flash.style.opacity = '0';
    skipHint.textContent = t('cinematic.skip');
    el.classList.remove('hidden', 'out');
    document.body.classList.add('cine-active');
    u.uScatter.value = 0;
    u.uFlap.value = 0;
    u.uDrift.value = 1;
    u.uAlpha.value = 0;
    field.points.rotation.set(0, 0, 0);
    field.points.position.set(0, 0, 0);
    camera.position.set(0, 0, 11);
  }

  function finish() {
    active = false;
    for (const c of cancels) c();
    cancels = [];
    document.body.classList.remove('cine-active');
    el.classList.add('out');
    setTimeout(() => {
      if (!active) el.classList.add('hidden');
    }, 900);
    const cb = onDone;
    onDone = null;
    cb?.();
  }

  function skip() {
    if (!active || time >= skipAt) return;
    // Drop everything before the finale and jump there.
    cues = cues.filter((c) => c.at >= skipAt);
    tweens = tweens.filter((tw) => tw.at >= skipAt);
    for (const c of cancels) c();
    cancels = [];
    time = skipAt;
  }
  el.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', (e) => {
    if (active) {
      e.stopImmediatePropagation();
      skip();
    }
  }, true);

  // ---- sequences ----------------------------------------------------------

  function playIntro(done) {
    const snap = 7.6;
    skipAt = snap - 0.6;
    endAt = snap + 0.75;
    begin([
      { at: 0, run: () => field.morphTo(dust(COUNT), 0.01) },
      { at: 0.7, run: () => say(lineSmall, t('travel.out'), 1.4) },
      { at: 2.0, run: () => field.morphTo(butterfly(COUNT), 2.4) },
      { at: 5.0, run: () => field.morphTo(iris(COUNT, 1.3), 1.6) },
      { at: 5.3, run: () => say(lineBig, t('title.name'), 1.3) },
      {
        at: snap - 0.6,
        run: () => {
          field.morphTo(iris(COUNT, 1.3), 0.01);
          Object.assign(lineBig, { textContent: t('title.name') });
          lineBig.classList.add('in');
          u.uAlpha.value = 1;
          u.uFlap.value = 0;
          u.uDrift.value = 0.12;
        },
      },
      { at: snap - 0.35, run: () => field.morphTo(iris(COUNT, 0.02), 0.35) },
      {
        at: snap,
        run: () => {
          hooks.sfx?.('shutter_click');
          hooks.sfx?.('flash_pop');
          flash.style.transition = 'none';
          flash.style.opacity = '1';
          lineSmall.classList.remove('in');
          lineBig.classList.remove('in');
        },
      },
      { at: snap + 0.15, run: () => { u.uScatter.value = 0.6; } },
      {
        at: snap + 0.75,
        run: () => {
          // Hand over to the game under the white flash, then let it fade.
          flash.style.transition = 'opacity 0.9s ease-out';
          flash.style.opacity = '0';
          finish();
        },
      },
    ], done);
    tween('uAlpha', 1, 0, 1.5);
    tween('uDrift', 0.12, 2.0, 2.4);
    tween('uFlap', 1, 3.6, 0.6);
    tween('uFlap', 0, 4.8, 0.4);
  }

  function playOutro(done) {
    const lines = [
      ['head', t('credits.title')],
      ['', t('credits.madeFor')],
      ['head', t('credits.teamHeading')],
      ...t.list('credits.team').map((l) => ['', l]),
      ['head', t('credits.assetsHeading')],
      ['', t('credits.assetsNote')],
    ].filter(([, text]) => text);
    const step = 0.85;
    const rolled = 2.2 + lines.length * step;
    const ash = Math.max(rolled + 3, 12);
    skipAt = ash;
    endAt = ash + 2.6;
    const list = [
      { at: 0, run: () => field.morphTo(dust(COUNT, 7), 0.01) },
      { at: 0.3, run: () => field.morphTo(textShape(COUNT, t('title.name').toUpperCase(), 9.5), 2.2) },
      { at: 4.2, run: () => field.morphTo(butterfly(COUNT, 0.75), 2.4) },
      ...lines.map(([kind, text], i) => ({
        at: 2.2 + i * step,
        run: () => {
          const row = document.createElement('div');
          row.className = `cine-credit ${kind}`;
          credits.appendChild(row);
          requestAnimationFrame(() => row.classList.add('in'));
          say(row, text, 0.9);
        },
      })),
      {
        at: ash,
        run: () => {
          credits.classList.add('fade');
          u.uAlpha.value = 1;
        },
      },
      { at: ash + 0.2, run: () => hooks.sfx?.('travel_whoosh') },
      { at: endAt, run: finish },
    ];
    begin(list, done);
    credits.classList.remove('fade');
    // Leave room for the credits column on wide screens.
    if (window.innerWidth > 700) field.points.position.x = -2.6;
    tween('uAlpha', 1, 0, 1.2);
    tween('uDrift', 0.15, 0.3, 2.2);
    tween('uFlap', 1, 6.2, 0.8);
    tween('uScatter', 1, ash + 0.2, 2.2);
    tween('uAlpha', 0, ash + 1.4, 1.2);
  }

  return {
    get active() {
      return active;
    },
    playIntro,
    playOutro,
    skip,
    update(dt) {
      if (!active) return;
      time += dt;
      while (cues.length && cues[0].at <= time) cues.shift().run();
      for (const tw of tweens) {
        if (time < tw.at) continue;
        if (tw.from === null) tw.from = u[tw.key].value;
        const k = Math.min(1, (time - tw.at) / tw.dur);
        u[tw.key].value = tw.from + (tw.to - tw.from) * ease(k);
      }
      tweens = tweens.filter((tw) => time < tw.at + tw.dur);
      field.update(dt);
      // A slow, floating camera.
      field.points.rotation.y = Math.sin(time * 0.25) * 0.18;
      field.points.rotation.x = Math.sin(time * 0.17) * 0.06;
      camera.position.z = 11 - Math.min(time, 10) * 0.12;
      if (time > endAt + 1 && active) finish();
    },
    /** @param {THREE.WebGLRenderer} renderer */
    render(renderer) {
      const c = renderer.domElement;
      const aspect = c.clientWidth / Math.max(1, c.clientHeight);
      if (Math.abs(camera.aspect - aspect) > 1e-3) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      u.uPixelRatio.value = renderer.getPixelRatio();
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
  };
}

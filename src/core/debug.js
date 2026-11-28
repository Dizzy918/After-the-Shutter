// Debug tools, only active with ?debug in the URL.
// Panel: FPS, state, time left, flags (click to toggle), player position.
// Keys: C colliders, P print position. (T, Y, V and 1–9/0/-/= arrive with the
// systems they control in Phases 2–5; they hook in through `game.debugActions`.)
import * as THREE from 'three';

export function isDebug() {
  return new URLSearchParams(window.location.search).has('debug');
}

/**
 * @param {any} game shared context (scene, player, colliders, input, ui, state, timeLeft, flags)
 */
export function createDebug(game) {
  if (!isDebug()) return { enabled: false, update() {} };
  // Console/automation access in debug mode only (e.g. `game.player.position`).
  window.game = game;

  const panel = document.createElement('div');
  panel.className = 'debug-panel';
  game.ui.root.appendChild(panel);
  const fpsEl = line(panel);
  const stateEl = line(panel);
  const timeEl = line(panel);
  const posEl = line(panel);
  const msgEl = line(panel);
  const keysEl = line(panel);
  keysEl.className = 'debug-keys';
  const flagsEl = document.createElement('div');
  flagsEl.className = 'debug-flags';
  panel.appendChild(flagsEl);

  let collidersMesh = null;
  let frames = 0;
  let acc = 0;
  let fps = 0;
  let refresh = 0;
  let lastFlagsKey = '';

  /** Extra key actions registered by later systems: { KeyT: { label, run } }. */
  game.debugActions = game.debugActions ?? {};

  const builtIn = {
    KeyC: {
      label: 'C colliders',
      run() {
        if (collidersMesh) {
          game.scene.remove(collidersMesh);
          collidersMesh.geometry.dispose();
          collidersMesh = null;
          say('colliders hidden');
        } else {
          collidersMesh = game.colliders.buildDebugMesh();
          game.scene.add(collidersMesh);
          say('colliders shown (red: edge, cyan: blocks camera, yellow: solid)');
        }
      },
    },
    KeyP: {
      label: 'P position',
      run() {
        const p = game.player.position;
        const text = `[${p.x.toFixed(2)}, 0, ${p.z.toFixed(2)}]`;
        console.info('[debug] player position', text);
        say(`position ${text} (also in console)`);
      },
    },
  };

  game.input.onKey((code) => {
    const action = builtIn[code] ?? game.debugActions[code];
    if (action) action.run();
  });

  flagsEl.addEventListener('click', (e) => {
    const name = /** @type {HTMLElement} */ (e.target).dataset?.flag;
    if (!name || !game.flags) return;
    if (typeof game.flags.toggle === 'function') game.flags.toggle(name);
    else game.flags[name] = !game.flags[name];
    lastFlagsKey = '';
  });

  function say(text) {
    msgEl.textContent = text;
  }

  function update(dt) {
    frames++;
    acc += dt;
    if (acc >= 0.5) {
      fps = frames / acc;
      frames = 0;
      acc = 0;
    }
    refresh -= dt;
    if (refresh > 0) return;
    refresh = 0.2;
    fpsEl.textContent = `FPS ${fps.toFixed(0)}  ·  draw calls ${game.renderer.info.render.calls}  ·  tris ${(game.renderer.info.render.triangles / 1000).toFixed(1)}k`;
    stateEl.textContent = `state ${game.state?.name ?? '—'}`;
    timeEl.textContent = `time left ${typeof game.timeLeft === 'number' ? game.timeLeft.toFixed(1) + ' s' : '—'}`;
    const p = game.player?.position ?? new THREE.Vector3();
    posEl.textContent = `player x ${p.x.toFixed(2)}  z ${p.z.toFixed(2)}`;
    const all = { ...builtIn, ...game.debugActions };
    keysEl.textContent = Object.values(all).map((a) => a.label).filter(Boolean).join('  ·  ');
    renderFlags();
  }

  function renderFlags() {
    const flags = game.flags ? (typeof game.flags.all === 'function' ? game.flags.all() : game.flags) : null;
    const key = flags ? JSON.stringify(flags) : 'none';
    if (key === lastFlagsKey) return;
    lastFlagsKey = key;
    flagsEl.replaceChildren();
    if (!flags) {
      flagsEl.textContent = 'flags —';
      return;
    }
    for (const [name, value] of Object.entries(flags)) {
      const el = document.createElement('span');
      el.dataset.flag = name;
      el.className = value ? 'on' : 'off';
      el.textContent = name;
      flagsEl.appendChild(el);
    }
  }

  return { enabled: true, update, say };
}

function line(parent) {
  const el = document.createElement('div');
  parent.appendChild(el);
  return el;
}

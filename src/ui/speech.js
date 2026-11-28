// Speech captions floating above heads (barks, ambient chatter, arrests).
// DOM bubbles projected from 3D each frame; hidden when off-screen or far away.
import * as THREE from 'three';

const MAX_DISTANCE = 26;

/**
 * @param {HTMLElement} ui
 * @param {THREE.Camera} camera
 */
export function createSpeech(ui, camera) {
  const layer = document.createElement('div');
  layer.className = 'speech-layer';
  ui.appendChild(layer);
  /** @type {{ el: HTMLElement, obj: THREE.Object3D, height: number, until: number, t: number }[]} */
  let bubbles = [];
  const v = new THREE.Vector3();

  function remove(b) {
    b.el.remove();
  }

  return {
    /**
     * @param {THREE.Object3D} obj speaker (root object; bubble sits above it)
     * @param {string} text
     * @param {{ seconds?: number, height?: number, loud?: boolean }} [opts]
     */
    say(obj, text, opts = {}) {
      if (!text || !obj) return;
      for (const b of bubbles.filter((x) => x.obj === obj)) remove(b);
      bubbles = bubbles.filter((x) => x.obj !== obj);
      const el = document.createElement('div');
      el.className = `speech${opts.loud ? ' loud' : ''}`;
      el.textContent = text;
      layer.appendChild(el);
      bubbles.push({ el, obj, height: opts.height ?? 2.45, until: opts.seconds ?? Math.min(6, 1.8 + text.length * 0.06), t: 0 });
    },
    /** @param {number} dt */
    update(dt) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      bubbles = bubbles.filter((b) => {
        b.t += dt;
        if (b.t > b.until) {
          remove(b);
          return false;
        }
        b.obj.getWorldPosition(v);
        const dist = v.distanceTo(camera.position);
        v.y += b.height;
        v.project(camera);
        const visible = v.z < 1 && dist < MAX_DISTANCE && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        b.el.style.display = visible ? 'block' : 'none';
        if (visible) {
          const fade = Math.min(1, (b.until - b.t) / 0.4, b.t / 0.15);
          b.el.style.opacity = fade.toFixed(2);
          b.el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        }
        return true;
      });
    },
    clear() {
      for (const b of bubbles) remove(b);
      bubbles = [];
    },
  };
}

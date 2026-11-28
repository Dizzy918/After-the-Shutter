// igloo.inc-style interface chrome: thin corner brackets and live monospace
// readouts framing the title screen, and button labels that decode when
// hovered. Pure DOM/CSS, no WebGL. The only words shown come from data/text.json
// (travel.out); the rest are numbers (coordinates, a ticking 1926 clock).
import './chrome.css';
import { t } from '../core/text.js';
import { scrambleIn } from './scramble.js';

/** Limehouse, on the Thames (the wharf is fictional; the coordinates are the area's). */
const LAT = 51.5098;
const LON = -0.0362;

/** @param {HTMLElement} ui interface root */
export function installChrome(ui) {
  // 1. Frame the title screen.
  const attach = () => {
    const title = ui.querySelector('.title-screen');
    if (!title || title.querySelector('.chrome')) return !!title;
    const c = document.createElement('div');
    c.className = 'chrome';
    c.innerHTML = `
      <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
      <div class="ro tl"><span class="rec"></span><span data-k="place"></span></div>
      <div class="ro tr"><span data-k="coords"></span></div>
      <div class="ro bl"><span data-k="clock"></span></div>
      <div class="ro br"><span data-k="frame"></span></div>`;
    title.appendChild(c);
    const place = c.querySelector('[data-k="place"]');
    const coords = c.querySelector('[data-k="coords"]');
    const clock = c.querySelector('[data-k="clock"]');
    const frame = c.querySelector('[data-k="frame"]');
    scrambleIn(place, t('travel.out').toUpperCase(), 1.6);
    const start = performance.now();
    const tick = () => {
      if (!c.isConnected) return;
      const s = (performance.now() - start) / 1000;
      // Coordinates drift a hair, like a live instrument.
      const j = Math.sin(s * 0.7) * 0.00004;
      coords.textContent = `${(LAT + j).toFixed(4)}° N  ${Math.abs(LON - j).toFixed(4)}° W`;
      // 16:59:00 and counting: the last minute before the photograph.
      const sec = Math.floor(s) % 60;
      clock.textContent = `16:59:${String(sec).padStart(2, '0')}  ·  1926`;
      frame.textContent = `F/8  ·  1/60  ·  ${String(Math.floor(s * 24) % 10000).padStart(4, '0')}`;
      requestAnimationFrame(tick);
    };
    tick();
    return true;
  };
  if (!attach()) {
    const mo = new MutationObserver(() => attach() && mo.disconnect());
    mo.observe(ui, { childList: true });
  }

  // 2. Buttons decode their label on hover (any .btn in the interface).
  /** @type {WeakMap<Element, () => void>} */
  const running = new WeakMap();
  ui.addEventListener('pointerover', (e) => {
    const btn = /** @type {HTMLElement} */ (e.target).closest?.('.btn');
    if (!btn || running.has(btn) || btn.children.length) return;
    const text = btn.textContent ?? '';
    if (!text.trim()) return;
    const cancel = scrambleIn(btn, text, 0.45);
    running.set(btn, cancel);
    setTimeout(() => running.delete(btn), 500);
  });
}

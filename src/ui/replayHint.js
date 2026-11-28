// A small corner reminder in the present after an ending: "R — Go back again"
// (quick replay, round-2 item 27). Returns show(on).
import { t } from '../core/text.js';

/** @param {HTMLElement} ui */
export function createReplayHint(ui) {
  const el = document.createElement('div');
  el.className = 'replay-hint hidden';
  ui.appendChild(el);
  let shown = false;
  return (on) => {
    if (on === shown) return;
    shown = on;
    if (on) {
      el.replaceChildren(Object.assign(document.createElement('kbd'), { textContent: 'R' }), document.createTextNode(` — ${t('endingCard.replay')}`));
      el.classList.remove('hidden');
    } else el.classList.add('hidden');
  };
}

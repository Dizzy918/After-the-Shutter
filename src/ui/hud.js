// In-run HUD. Phase 2: the 60-second countdown (top centre).
// Phase 3 adds the held item and the coin (bottom left).
import { formatTimer } from '../core/clock.js';

/** @param {HTMLElement} ui */
export function createHud(ui) {
  const timer = document.createElement('div');
  timer.className = 'hud-timer hidden';
  ui.appendChild(timer);
  let lastText = '';
  return {
    /** @param {number | null} secondsLeft null hides the timer */
    setTimer(secondsLeft) {
      if (secondsLeft === null) {
        timer.classList.add('hidden');
        lastText = '';
        return;
      }
      timer.classList.remove('hidden');
      const text = formatTimer(secondsLeft);
      if (text !== lastText) {
        timer.textContent = text;
        lastText = text;
        timer.classList.toggle('urgent', secondsLeft <= 10);
      }
    },
  };
}

// "Click to look around" hint, shown in playable states while the mouse is not
// captured (e.g. pointer lock was refused). Phase 8 replaces it with onboarding.
import { t } from '../core/text.js';

export function createLockHint(game) {
  const el = document.createElement('div');
  el.className = 'lock-hint hidden';
  const strong = document.createElement('strong');
  const span = document.createElement('span');
  el.append(strong, span);
  el.addEventListener('click', () => game.requestLock());
  game.ui.root.appendChild(el);
  let shown = false;
  return {
    update() {
      const want = game.machine.playable && !game.input.locked;
      if (want !== shown) {
        shown = want;
        strong.textContent = t('hints.clickToLook');
        span.textContent = t('hints.controls');
        el.classList.toggle('hidden', !want);
      }
    },
  };
}

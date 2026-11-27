// "Click to look around" hint, shown in playable states while the mouse is not
// captured (e.g. pointer lock was refused). Phase 8 replaces it with onboarding.

export function createLockHint(game) {
  const el = document.createElement('div');
  el.className = 'lock-hint hidden';
  el.innerHTML = '<strong>Click to look around</strong><span>WASD move · Shift sprint · E interact · Esc pause</span>';
  el.addEventListener('click', () => game.requestLock());
  game.ui.root.appendChild(el);
  let shown = false;
  return {
    update() {
      const want = game.machine.playable && !game.input.locked;
      if (want !== shown) {
        shown = want;
        el.classList.toggle('hidden', !want);
      }
    },
  };
}

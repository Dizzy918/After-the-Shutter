// "Click to look around" hint, shown whenever the mouse is not captured.
// (Phase 8 replaces this with proper onboarding.)

export function createLockHint(game) {
  const el = document.createElement('div');
  el.className = 'lock-hint';
  el.innerHTML = '<strong>Click to look around</strong><span>WASD move · Shift sprint · Esc release mouse</span>';
  el.addEventListener('click', () => game.renderer.domElement.click());
  game.ui.appendChild(el);
  const sync = () => el.classList.toggle('hidden', game.input.locked);
  document.addEventListener('pointerlockchange', sync);
  sync();
  return el;
}

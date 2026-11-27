// Title screen (Phase 2 minimal: name, Start/Continue, endings count).
// Phase 8 adds title art, Settings, Credits and the gallery button.

/**
 * @param {HTMLElement} ui
 * @param {{ onStart: () => void }} handlers
 */
export function createTitle(ui, { onStart }) {
  const el = document.createElement('div');
  el.className = 'title-screen hidden';
  el.innerHTML = `
    <div class="title-card">
      <h1>After the Shutter</h1>
      <p class="tagline">Sixty seconds in 1926. One photograph. A hundred years of consequences.</p>
      <button class="btn primary" data-act="start">Start</button>
      <p class="title-progress"></p>
    </div>`;
  ui.appendChild(el);
  const start = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="start"]'));
  const progress = /** @type {HTMLElement} */ (el.querySelector('.title-progress'));
  start.addEventListener('click', () => onStart());
  return {
    /** @param {{ canContinue: boolean, found: number, total: number }} info */
    show({ canContinue, found, total }) {
      start.textContent = canContinue ? 'Continue' : 'Start';
      progress.textContent = `Endings found: ${found} / ${total}`;
      el.classList.remove('hidden');
      start.focus({ preventScroll: true });
    },
    hide() {
      el.classList.add('hidden');
    },
  };
}

// Pause overlay (Phase 2 minimal: Resume, Quit to title).
// Phase 8 adds Endings and Settings.

/**
 * @param {HTMLElement} ui
 * @param {{ onResume: () => void, onQuit: () => void }} handlers
 */
export function createPause(ui, { onResume, onQuit }) {
  const el = document.createElement('div');
  el.className = 'pause-screen hidden';
  el.innerHTML = `
    <div class="pause-card">
      <h2>Paused</h2>
      <button class="btn primary" data-act="resume">Resume</button>
      <button class="btn" data-act="quit">Quit to title</button>
    </div>`;
  ui.appendChild(el);
  el.querySelector('[data-act="resume"]').addEventListener('click', () => onResume());
  el.querySelector('[data-act="quit"]').addEventListener('click', () => onQuit());
  return {
    show() {
      el.classList.remove('hidden');
    },
    hide() {
      el.classList.add('hidden');
    },
  };
}

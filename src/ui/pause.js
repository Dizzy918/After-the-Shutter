// Pause overlay (Phase 2 minimal: Resume, Quit to title).
// Phase 8 adds Endings and Settings.
import { t } from '../core/text.js';

/**
 * @param {HTMLElement} ui
 * @param {{ onResume: () => void, onQuit: () => void, onGallery: () => void }} handlers
 */
export function createPause(ui, { onResume, onQuit, onGallery }) {
  const el = document.createElement('div');
  el.className = 'pause-screen hidden';
  el.innerHTML = `
    <div class="pause-card">
      <h2></h2>
      <button class="btn primary" data-act="resume"></button>
      <button class="btn" data-act="gallery"></button>
      <button class="btn" data-act="quit"></button>
    </div>`;
  ui.appendChild(el);
  el.querySelector('[data-act="resume"]').addEventListener('click', () => onResume());
  el.querySelector('[data-act="quit"]').addEventListener('click', () => onQuit());
  el.querySelector('[data-act="gallery"]').addEventListener('click', () => onGallery());
  return {
    show() {
      el.querySelector('h2').textContent = t('pause.title');
      el.querySelector('[data-act="resume"]').textContent = t('pause.resume');
      el.querySelector('[data-act="quit"]').textContent = t('pause.quit');
      el.querySelector('[data-act="gallery"]').textContent = t('title.endingsMenu');
      el.classList.remove('hidden');
    },
    hide() {
      el.classList.add('hidden');
    },
  };
}

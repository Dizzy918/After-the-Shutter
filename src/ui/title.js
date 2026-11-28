// Title screen (Phase 2 minimal: name, Start/Continue, endings count).
// Phase 8 adds title art, Settings, Credits and the gallery button.
import { t } from '../core/text.js';

/**
 * @param {HTMLElement} ui
 * @param {{ onStart: () => void, onGallery: () => void }} handlers
 */
export function createTitle(ui, { onStart, onGallery }) {
  const el = document.createElement('div');
  el.className = 'title-screen hidden';
  el.innerHTML = `
    <div class="title-card">
      <h1></h1>
      <p class="tagline"></p>
      <button class="btn primary" data-act="start"></button>
      <button class="btn" data-act="gallery"></button>
      <p class="title-progress"></p>
    </div>`;
  ui.appendChild(el);
  const start = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="start"]'));
  const progress = /** @type {HTMLElement} */ (el.querySelector('.title-progress'));
  start.addEventListener('click', () => onStart());
  const gallery = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="gallery"]'));
  gallery.addEventListener('click', () => onGallery());
  return {
    /** @param {{ canContinue: boolean, found: number, total: number }} info */
    show({ canContinue, found, total }) {
      el.querySelector('h1').textContent = t('title.name');
      el.querySelector('.tagline').textContent = t('title.tagline');
      start.textContent = canContinue ? t('title.continue') : t('title.start');
      progress.textContent = t('title.endings', { found, total });
      gallery.textContent = t('title.endingsMenu');
      el.classList.remove('hidden');
      start.focus({ preventScroll: true });
    },
    hide() {
      el.classList.add('hidden');
    },
  };
}

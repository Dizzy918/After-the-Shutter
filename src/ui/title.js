// Title screen (Phase 2 minimal: name, Start/Continue, endings count).
// Phase 8 adds title art, Settings, Credits and the gallery button.
import { t } from '../core/text.js';
import { hasAsset, assetUrl } from '../core/assets.js';

const LOGO = 'assets/images/logo.png';
const LOGO_ALT = 'assets/images/logo_alt.png';

/**
 * @param {HTMLElement} ui
 * @param {{ onStart: () => void, onGallery: () => void, onSettings?: () => void, onCredits?: () => void }} handlers
 */
export function createTitle(ui, { onStart, onGallery, onSettings, onCredits }) {
  const el = document.createElement('div');
  el.className = 'title-screen hidden';
  el.innerHTML = `
    <div class="title-card">
      <h1></h1>
      <p class="tagline"></p>
      <button class="btn primary" data-act="start"></button>
      <button class="btn" data-act="gallery"></button>
      <button class="btn" data-act="settings"></button>
      <button class="btn" data-act="credits"></button>
      <p class="title-progress"></p>
    </div>`;
  // Title art (ASSETS.md I1): the sky in its upper third is left empty for the name.
  if (hasAsset('assets/images/title_art.jpg')) {
    el.style.backgroundImage = `linear-gradient(to bottom, rgba(10, 12, 16, 0.1) 30%, rgba(10, 12, 16, 0.75)), url("${assetUrl('assets/images/title_art.jpg')}")`;
    el.classList.add('with-art');
  }
  ui.appendChild(el);
  const start = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="start"]'));
  const progress = /** @type {HTMLElement} */ (el.querySelector('.title-progress'));
  start.addEventListener('click', () => onStart());
  const gallery = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="gallery"]'));
  gallery.addEventListener('click', () => onGallery());
  const settingsBtn = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="settings"]'));
  const creditsBtn = /** @type {HTMLButtonElement} */ (el.querySelector('[data-act="credits"]'));
  settingsBtn.addEventListener('click', () => onSettings?.());
  creditsBtn.addEventListener('click', () => onCredits?.());
  return {
    /** @param {{ canContinue: boolean, found: number, total: number }} info */
    show({ canContinue, found, total }) {
      const h1 = el.querySelector('h1');
      // The logo art (ASSETS.md I2) when it exists; the name stays as its alt text.
      // logo_alt (one line) on narrow screens, where the main logo's iris can read like an "o".
      const narrow = window.innerWidth < 700;
      const logo = (narrow ? [LOGO_ALT, LOGO] : [LOGO, LOGO_ALT]).find(hasAsset);
      if (logo) {
        const img = document.createElement('img');
        img.className = 'title-logo';
        img.src = assetUrl(logo);
        img.alt = t('title.name');
        h1.replaceChildren(img);
      } else {
        h1.textContent = t('title.name');
      }
      el.querySelector('.tagline').textContent = t('title.tagline');
      start.textContent = canContinue ? t('title.continue') : t('title.start');
      progress.textContent = t('title.endings', { found, total });
      gallery.textContent = t('title.endingsMenu');
      settingsBtn.textContent = t('title.settings');
      creditsBtn.textContent = t('title.credits');
      el.classList.remove('hidden');
      start.focus({ preventScroll: true });
    },
    hide() {
      el.classList.add('hidden');
    },
    /** True while the opaque title art fills the screen (the 3D scene behind it needn't be drawn). */
    get coversScene() {
      return el.classList.contains('with-art') && !el.classList.contains('hidden');
    },
  };
}

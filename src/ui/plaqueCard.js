// The plaque, read up close ("E — Read"): title and text from data/endings.json.
import { t } from '../core/text.js';

/** @param {HTMLElement} ui */
export function createPlaqueCard(ui) {
  const el = document.createElement('div');
  el.className = 'plaque-card hidden';
  const title = document.createElement('div');
  title.className = 'plaque-title';
  const text = document.createElement('div');
  text.className = 'plaque-text';
  const hint = document.createElement('div');
  hint.className = 'plaque-hint';
  el.append(title, text, hint);
  ui.appendChild(el);
  let open = false;
  return {
    get open() {
      return open;
    },
    /** @param {{ title: string, text: string }} plaque */
    show(plaque) {
      title.textContent = plaque.title ?? '';
      title.style.display = plaque.title ? '' : 'none';
      text.textContent = plaque.text ?? '';
      hint.textContent = `E — ${t('plaque.close')}`;
      el.classList.remove('hidden');
      open = true;
    },
    hide() {
      el.classList.add('hidden');
      open = false;
    },
  };
}

// Shared full-screen panel (settings, credits): a card with a heading, content
// and a Back button. Esc closes it (capture phase, so the pause menu underneath
// doesn't also react).
import { t } from '../core/text.js';

/**
 * @param {HTMLElement} ui
 * @param {string} className extra class for styling
 * @param {(body: HTMLElement) => void} render fills the body each time it opens
 * @param {string} titleKey text key for the heading
 */
export function createOverlay(ui, className, render, titleKey) {
  const el = document.createElement('div');
  el.className = `overlay ${className} hidden`;
  const card = document.createElement('div');
  card.className = 'overlay-card';
  const h = document.createElement('h2');
  const body = document.createElement('div');
  body.className = 'overlay-body';
  const back = document.createElement('button');
  back.className = 'btn';
  card.append(h, body, back);
  el.appendChild(card);
  ui.appendChild(el);
  let open = false;
  let onClose = null;

  function hide() {
    if (!open) return;
    el.classList.add('hidden');
    open = false;
    const cb = onClose;
    onClose = null;
    cb?.();
  }
  back.addEventListener('click', hide);
  window.addEventListener('keydown', (e) => {
    if (open && e.code === 'Escape') {
      e.stopImmediatePropagation();
      hide();
    }
  }, true);

  return {
    get open() {
      return open;
    },
    /** @param {() => void} [whenClosed] */
    show(whenClosed) {
      h.textContent = t(titleKey);
      back.textContent = t('settings.back');
      body.replaceChildren();
      render(body);
      onClose = whenClosed ?? null;
      el.classList.remove('hidden');
      open = true;
      back.focus({ preventScroll: true });
    },
    hide,
  };
}

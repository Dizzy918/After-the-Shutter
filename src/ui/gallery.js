// The endings gallery (title screen and pause menu): 12 cards. Found endings
// show the photo, name and caption; unfound ones a dark slot and the hint.
import { t } from '../core/text.js';
import { hasAsset, assetUrl } from '../core/assets.js';

/**
 * @param {HTMLElement} ui
 * @param {{ endings: any[], save: any }} deps
 */
export function createGallery(ui, { endings, save }) {
  const el = document.createElement('div');
  el.className = 'gallery hidden';
  const head = document.createElement('div');
  head.className = 'gallery-head';
  const title = document.createElement('h2');
  const progress = document.createElement('span');
  const close = document.createElement('button');
  close.className = 'btn';
  head.append(title, progress, close);
  const grid = document.createElement('div');
  grid.className = 'gallery-grid';
  el.append(head, grid);
  ui.appendChild(el);
  let open = false;
  let onClose = null;
  // MANIFEST: the locked slot arrived as .jpg (ASSETS.md says .png); accept either.
  const lockedArt = ['assets/images/gallery_slot_locked.jpg', 'assets/images/gallery_slot_locked.png'].find(hasAsset) ?? null;

  function hide() {
    el.classList.add('hidden');
    open = false;
    const cb = onClose;
    onClose = null;
    cb?.();
  }
  close.addEventListener('click', hide);
  window.addEventListener('keydown', (e) => {
    if (open && e.code === 'Escape') {
      e.stopImmediatePropagation();
      hide();
    }
  }, true);

  function render() {
    const found = save.get('endings');
    const photos = save.get('photos');
    const list = [...endings].sort((a, b) => a.priority - b.priority);
    const n = list.filter((e) => found[e.id]).length;
    title.textContent = t('gallery.title');
    progress.textContent = t('gallery.progress', { found: n, total: list.length });
    close.textContent = t('gallery.close');
    grid.replaceChildren();
    list.forEach((e, i) => {
      const card = document.createElement('div');
      const isFound = !!found[e.id];
      card.className = `gallery-card${isFound ? ' found' : ''}`;
      const pic = document.createElement('div');
      pic.className = 'gallery-pic';
      if (isFound && photos[e.id]) {
        const img = document.createElement('img');
        img.src = photos[e.id];
        img.alt = '';
        pic.appendChild(img);
      } else if (isFound && e.id === 'arrested' && hasAsset('assets/images/wanted_card.png')) {
        pic.style.backgroundImage = `url("${assetUrl('assets/images/wanted_card.png')}")`;
        pic.classList.add('wanted-art');
      } else if (isFound && e.id === 'arrested') {
        pic.classList.add('wanted-mini');
        pic.textContent = t('arrest.title');
      } else if (!isFound && lockedArt) {
        pic.style.backgroundImage = `url("${assetUrl(lockedArt)}")`;
        pic.classList.add('locked-art');
      } else if (!isFound) {
        pic.textContent = '?';
      }
      const num = document.createElement('div');
      num.className = 'gallery-num';
      num.textContent = String(i + 1);
      const name = document.createElement('div');
      name.className = 'gallery-name';
      name.textContent = isFound ? e.name : t('gallery.locked');
      const line = document.createElement('div');
      line.className = 'gallery-line';
      line.textContent = isFound ? (e.caption ?? []).join(' ') : e.hint ?? '';
      card.append(pic, num, name, line);
      grid.appendChild(card);
    });
  }

  return {
    get open() {
      return open;
    },
    /** @param {() => void} [whenClosed] */
    show(whenClosed) {
      render();
      onClose = whenClosed ?? null;
      el.classList.remove('hidden');
      open = true;
    },
    hide,
  };
}

// Arrival in the changed present (GAME_DESIGN §10.3): the caption plays in
// short beats, the 1926 photo flutters in like a newspaper clipping (or a
// WANTED poster after an arrest), then the ending card slides out.
// Also used for plain caption beats (the first-run baseline intro).
import { t } from '../core/text.js';
import { hasAsset, assetUrl } from '../core/assets.js';

const BEAT = 2.3; // seconds per caption beat
const CARD_TIME = 5;

/** @param {HTMLElement} ui */
export function createArrival(ui) {
  const caption = el('div', 'caption hidden');
  const clip = el('div', 'clipping hidden');
  const card = el('div', 'ending-card hidden');
  const cardArt = ['assets/images/ending_card_bg.jpg', 'assets/images/ending_card_bg.png'].find(hasAsset);
  if (cardArt) {
    card.style.backgroundImage = `url("${assetUrl(cardArt)}")`;
    card.classList.add('with-art');
  }
  ui.append(caption, clip, card);
  /** @type {number[]} */
  let timers = [];
  const later = (s, fn) => timers.push(window.setTimeout(fn, s * 1000));

  function clear() {
    for (const id of timers) clearTimeout(id);
    timers = [];
    for (const e of [caption, clip, card]) {
      e.classList.add('hidden');
      e.classList.remove('in', 'out');
    }
  }

  /** Show lines one after another; returns the total time in seconds. */
  function beats(lines) {
    lines = (lines ?? []).filter(Boolean);
    lines.forEach((line, i) => {
      later(i * BEAT, () => {
        caption.textContent = line;
        caption.classList.remove('hidden', 'in');
        void caption.offsetWidth; // restart the fade
        caption.classList.add('in');
      });
    });
    later(lines.length * BEAT, () => caption.classList.add('hidden'));
    return lines.length * BEAT;
  }

  function fillClipping(photo, arrested) {
    clip.replaceChildren();
    clip.classList.toggle('wanted', !!arrested);
    const frame = arrested ? 'assets/images/wanted_card.png' : 'assets/images/photo_frame.png';
    const framed = hasAsset(frame);
    clip.classList.toggle('framed', framed);
    clip.style.backgroundImage = '';
    if (framed) {
      // The art has a window (MANIFEST.md): the photo / mugshot goes under it.
      const art = el('div', 'clip-art');
      const inner = arrested ? el('div', 'clip-window wanted-figure') : document.createElement('img');
      if (!arrested) {
        inner.className = 'clip-window';
        if (photo) /** @type {HTMLImageElement} */ (inner).src = photo;
        /** @type {HTMLImageElement} */ (inner).alt = '';
      }
      const top = document.createElement('img');
      top.className = 'clip-frame';
      top.src = assetUrl(frame);
      top.alt = '';
      art.append(inner, top);
      clip.append(art);
      if (arrested) clip.append(el('div', 'wanted-sub', t('arrest.subtitle')));
      return;
    }
    if (arrested) {
      clip.append(el('div', 'wanted-title', t('arrest.title')), el('div', 'wanted-figure'), el('div', 'wanted-sub', t('arrest.subtitle')));
    } else {
      clip.append(el('div', 'masthead', t('photo.masthead')));
      if (photo) {
        const img = document.createElement('img');
        img.src = photo;
        img.alt = '';
        clip.append(img);
      } else clip.append(el('div', 'photo-missing'));
    }
  }

  return {
    clear,
    beats(lines) {
      clear();
      beats(lines);
    },
    /**
     * @param {{ ending: any, index: number, total: number, isNew: boolean, photo: string | null, arrested: boolean }} a
     */
    play({ ending, index, total, isNew, photo, arrested }) {
      clear();
      const captionTime = beats(ending.caption);
      fillClipping(photo, arrested);
      later(0.4, () => {
        clip.classList.remove('hidden');
        void clip.offsetWidth;
        clip.classList.add('in');
      });
      later(captionTime + CARD_TIME, () => clip.classList.add('out'));
      card.replaceChildren(
        el('div', 'ending-label', `${t('endingCard.label')} ${index} ${t('endingCard.of')} ${total}`),
        el('div', 'ending-name', ending.name),
      );
      if (isNew) card.append(el('div', 'ending-new', t('endingCard.new')));
      // Quick replay (round-2 item 27): R, or Back/Select on a gamepad.
      const replay = el('div', 'ending-replay');
      replay.append(el('kbd', '', 'R'), el('span', '', ` — ${t('endingCard.replay')}`));
      card.append(replay);
      later(captionTime, () => {
        card.classList.remove('hidden');
        void card.offsetWidth;
        card.classList.add('in');
      });
      later(captionTime + CARD_TIME, () => card.classList.add('out'));
      later(captionTime + CARD_TIME + 1, () => {
        card.classList.add('hidden');
        clip.classList.add('hidden');
      });
    },
  };
}

function el(tag, className, text) {
  const e = document.createElement(tag);
  e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

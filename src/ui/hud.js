// In-run HUD: the 60-second countdown (top centre), the held item and the coin
// (bottom left). Item icons come from public/assets/images/icon_<item>.png when
// the assets teammate has added them; until then a lettered placeholder shows.
import { formatTimer } from '../core/clock.js';
import { hasAsset, assetUrl, iconPath } from '../core/assets.js';
import { t } from '../core/text.js';
import { drawWatch } from './watch.js';

/** @param {HTMLElement} ui */
export function createHud(ui) {
  const timer = document.createElement('div');
  timer.className = 'hud-timer hidden';
  timer.innerHTML = '<canvas class="watch" width="192" height="192"></canvas><span class="digits"></span>';
  ui.appendChild(timer);
  const watch = /** @type {HTMLCanvasElement} */ (timer.querySelector('.watch'));
  const digits = /** @type {HTMLElement} */ (timer.querySelector('.digits'));

  const inv = document.createElement('div');
  inv.className = 'hud-inventory hidden';
  inv.innerHTML = `
    <div class="slot"><div class="icon"></div><div class="slot-text"><span class="name"></span><span class="use"></span></div></div>
    <div class="coin"><div class="icon"></div><span class="coin-text"></span></div>`;
  ui.appendChild(inv);
  const slotIcon = /** @type {HTMLElement} */ (inv.querySelector('.slot .icon'));
  const slotName = /** @type {HTMLElement} */ (inv.querySelector('.slot .name'));
  const slotUse = /** @type {HTMLElement} */ (inv.querySelector('.slot .use'));
  const coinBox = /** @type {HTMLElement} */ (inv.querySelector('.coin'));
  const coinIcon = /** @type {HTMLElement} */ (inv.querySelector('.coin .icon'));
  const coinText = /** @type {HTMLElement} */ (inv.querySelector('.coin-text'));
  setIcon(coinIcon, 'coin');

  let lastText = '';
  let lastInv = '';
  return {
    /** @param {number | null} secondsLeft null hides the timer */
    setTimer(secondsLeft) {
      if (secondsLeft === null) {
        timer.classList.add('hidden');
        lastText = '';
        return;
      }
      timer.classList.remove('hidden');
      drawWatch(watch, secondsLeft);
      const text = formatTimer(secondsLeft);
      if (text !== lastText) {
        digits.textContent = text;
        lastText = text;
        timer.classList.toggle('urgent', secondsLeft <= 10);
      }
    },
    /**
     * @param {{ itemId: string | null, name: string, useHint: string | null, coins: number } | null} state null hides
     */
    setInventory(state) {
      const sig = JSON.stringify(state);
      if (sig === lastInv) return;
      lastInv = sig;
      if (!state) {
        inv.classList.add('hidden');
        return;
      }
      inv.classList.remove('hidden');
      inv.querySelector('.slot').classList.toggle('empty', !state.itemId);
      setIcon(slotIcon, state.itemId);
      slotName.textContent = state.itemId ? state.name : t('hud.emptyHands');
      slotUse.textContent = state.itemId ? [state.useHint, t('hud.drop')].filter(Boolean).join('   ') : '';
      coinBox.classList.toggle('spent', state.coins <= 0);
      coinText.textContent = state.coins > 0 ? t('hud.coin', { count: state.coins }) : t('hud.noCoin');
    },
  };
}

/** Real icon if the file exists, otherwise a lettered placeholder. */
function setIcon(el, itemId) {
  el.replaceChildren();
  el.classList.toggle('placeholder', true);
  if (!itemId) return;
  if (hasAsset(iconPath(itemId))) {
    const img = document.createElement('img');
    img.src = assetUrl(iconPath(itemId));
    img.alt = '';
    el.appendChild(img);
    el.classList.remove('placeholder');
  } else {
    el.textContent = itemId[0].toUpperCase();
  }
}

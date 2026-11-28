// Loading bar shown while the models download (CLAUDE.md: show a loading bar).
import { t } from '../core/text.js';

/** @param {HTMLElement} ui */
export function createLoading(ui) {
  const el = document.createElement('div');
  el.className = 'loading';
  const label = document.createElement('div');
  label.className = 'loading-label';
  label.textContent = t('loading.label');
  const bar = document.createElement('div');
  bar.className = 'loading-bar';
  const fill = document.createElement('div');
  bar.appendChild(fill);
  const tip = document.createElement('div');
  tip.className = 'loading-tip';
  const tips = t.list('loading.tips');
  tip.textContent = tips.length ? tips[Math.floor(Math.random() * tips.length)] : '';
  el.append(label, bar, tip);
  ui.appendChild(el);
  return {
    /** @param {number} f 0..1 */
    set(f) {
      fill.style.width = `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%`;
    },
    done() {
      el.remove();
    },
  };
}

// Settings: master / music / effects volume, mouse sensitivity, invert Y.
// Saved to localStorage immediately; audio and camera read them live.
import { t } from '../core/text.js';
import { createOverlay } from './overlay.js';

const SENS = { min: 0.0008, max: 0.005 };

/**
 * @param {HTMLElement} ui
 * @param {{ save: any, onChange: (settings: any) => void }} deps
 */
export function createSettings(ui, { save, onChange }) {
  function set(patch) {
    save.update('settings', patch);
    onChange(save.get('settings'));
  }

  function slider(body, key, label, value, toStored) {
    const row = document.createElement('label');
    row.className = 'setting-row';
    const name = document.createElement('span');
    name.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.value = String(Math.round(value * 100));
    input.addEventListener('input', () => set({ [key]: toStored(Number(input.value) / 100) }));
    row.append(name, input);
    body.appendChild(row);
  }

  return createOverlay(ui, 'settings-screen', (body) => {
    const s = save.get('settings');
    const same = (v) => v;
    slider(body, 'master', t('settings.master'), s.master, same);
    slider(body, 'music', t('settings.music'), s.music, same);
    slider(body, 'sfx', t('settings.sfx'), s.sfx, same);
    slider(body, 'sensitivity', t('settings.sensitivity'), (s.sensitivity - SENS.min) / (SENS.max - SENS.min), (f) => SENS.min + f * (SENS.max - SENS.min));
    const row = document.createElement('label');
    row.className = 'setting-row';
    const name = document.createElement('span');
    name.textContent = t('settings.invertY');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !!s.invertY;
    box.addEventListener('change', () => set({ invertY: box.checked }));
    row.append(name, box);
    body.appendChild(row);
  }, 'settings.title');
}

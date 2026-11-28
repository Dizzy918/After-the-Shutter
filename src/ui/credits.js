// Credits: the writer's text (credits.*) plus asset licences generated from
// docs/ASSETS.md §6.
import { t } from '../core/text.js';
import { createOverlay } from './overlay.js';
import { licenceLines } from '../core/licences.js';

/**
 * @param {HTMLElement} ui
 * @param {string} assetsDoc ASSETS.md contents (imported ?raw)
 */
export function createCredits(ui, assetsDoc) {
  const licences = licenceLines(assetsDoc ?? '');
  const add = (body, tag, text, cls) => {
    const e = document.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    body.appendChild(e);
    return e;
  };
  return createOverlay(ui, 'credits-screen', (body) => {
    add(body, 'p', t('credits.madeFor'), 'credits-lead');
    add(body, 'h3', t('credits.teamHeading'));
    for (const line of t.list('credits.team')) add(body, 'p', line);
    add(body, 'h3', t('credits.assetsHeading'));
    add(body, 'p', t('credits.assetsNote'));
    const list = document.createElement('ul');
    list.className = 'credits-licences';
    for (const line of licences) add(list, 'li', line);
    body.appendChild(list);
  }, 'credits.title');
}

// Self-hosted fonts from the assets teammate (MANIFEST.md): Playfair Display
// for titles/captions, Inter for the HUD. Registered only when the files exist;
// until then the CSS falls back to Georgia / system-ui.
import { hasAsset, assetUrl } from '../core/assets.js';

const FACES = [
  { family: 'Playfair Display', file: 'assets/fonts/PlayfairDisplay-latin.woff2', weight: '400 900', style: 'normal' },
  { family: 'Playfair Display', file: 'assets/fonts/PlayfairDisplay-Italic-latin.woff2', weight: '400 900', style: 'italic' },
  { family: 'Inter', file: 'assets/fonts/Inter-latin.woff2', weight: '400 700', style: 'normal' },
];

export function registerFonts() {
  const css = FACES.filter((f) => hasAsset(f.file))
    .map((f) => `@font-face { font-family: '${f.family}'; src: url('${assetUrl(f.file)}') format('woff2'); font-weight: ${f.weight}; font-style: ${f.style}; font-display: swap; }`)
    .join('\n');
  if (!css) return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

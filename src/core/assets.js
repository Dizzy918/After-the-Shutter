// Asset access. Phase 3: existence checks so UI images fall back to placeholders
// without 404s. Phase 6 adds the GLTF/texture loaders, cache and loading bar here.
// Files and names: docs/ASSETS.md (owned by the assets teammate; read-only for code).
import files from 'virtual:asset-list';

const available = new Set(files);

/** @param {string} path like 'assets/images/icon_ball.png' */
export function hasAsset(path) {
  return available.has(path);
}

/** URL for a file in public/ that works with base './'. */
export function assetUrl(path) {
  return `./${path}`;
}

/** Path of an inventory icon (ASSETS.md I25: icon_<item>.png). */
export function iconPath(itemId) {
  return `assets/images/icon_${itemId}.png`;
}

/** Every existing file under a folder, e.g. listAssets('assets/audio/sfx/'). */
export function listAssets(prefix) {
  return files.filter((f) => f.startsWith(prefix));
}

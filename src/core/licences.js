// Credits from the licence log in docs/ASSETS.md §6 (owned by the assets
// teammate): "The Credits screen and README are generated from it."
// Pure: takes the markdown, returns display lines. Attribution data, not wording.

/**
 * @param {string} md the whole ASSETS.md
 * @returns {string[]} CC-BY assets one per line (attribution required), others grouped by author
 */
export function licenceLines(md) {
  const section = md.split(/^## 6\./m)[1]?.split(/^## /m)[0] ?? '';
  const rows = section
    .split('\n')
    .filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l) && !/\|\s*File\s*\|/.test(l))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))
    .filter((c) => c.length >= 4 && !/example/i.test(c[0]));
  const byOthers = new Map();
  const attributed = [];
  for (const [file, source, author, licence] of rows) {
    // A quoted model name ("Old Truck"), else the asset's folder (textures, images, voice…).
    const quoted = file.match(/\("([^"]+)"\)/)?.[1];
    const path = file.match(/`([^`]+)`/)?.[1] ?? file;
    const folder = path.split('/').filter((p) => p && !p.includes('*') && !p.includes('.') && p !== 'audio')[0];
    const title = (quoted ?? (/[*]/.test(path) ? folder : null) ?? file.match(/\(([^)]+)\)/)?.[1] ?? path).replace(/`/g, '');
    const site = source.match(/https?:\/\/([^/\s]+)/)?.[1] ?? source;
    if (/CC-BY/i.test(licence)) {
      attributed.push(`“${title}” by ${author} (${site}), ${licence}`);
    } else {
      const key = `${author} — ${licence}`;
      if (!byOthers.has(key)) byOthers.set(key, []);
      if (!byOthers.get(key).includes(title)) byOthers.get(key).push(title);
    }
  }
  const grouped = [...byOthers].map(([key, titles]) => `${key}: ${titles.join(', ')}`);
  return [...attributed, ...grouped];
}

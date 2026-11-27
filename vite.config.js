import { defineConfig } from 'vite';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ASSET_ROOT = 'public/assets';

/** Every file under public/assets, as URL paths relative to the site root ("assets/images/x.png"). */
function listAssets() {
  const out = [];
  const walk = (dir) => {
    let entries = [];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (name.startsWith('.') || name.endsWith('.md')) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(relative('public', full).split(sep).join('/'));
    }
  };
  walk(ASSET_ROOT);
  return out.sort();
}

/**
 * `import files from 'virtual:asset-list'` gives the list of asset files that
 * actually exist, so code can keep its placeholder (and avoid 404s in the
 * console) until the assets teammate adds a file. Refreshes in dev when files
 * are added or removed.
 */
function assetListPlugin() {
  const id = 'virtual:asset-list';
  const resolved = '\0' + id;
  return {
    name: 'asset-list',
    resolveId(source) {
      if (source === id) return resolved;
    },
    load(loadId) {
      if (loadId === resolved) return `export default ${JSON.stringify(listAssets())};`;
    },
    configureServer(server) {
      const refresh = (file) => {
        if (!file.split(sep).join('/').includes(ASSET_ROOT)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(ASSET_ROOT);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

// base './' so the build works from any path (Render static site, local preview).
// JSON in data/ is imported directly by code (Vite handles .json imports natively).
export default defineConfig({
  base: './',
  plugins: [assetListPlugin()],
  server: {
    fs: { allow: ['.'] },
  },
  build: {
    outDir: 'dist',
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
});

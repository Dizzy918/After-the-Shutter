import { defineConfig } from 'vite';

// base './' so the build works from any path (Render static site, local preview).
// JSON in data/ is imported directly by code (Vite handles .json imports natively).
export default defineConfig({
  base: './',
  server: {
    fs: { allow: ['.'] },
  },
  build: {
    outDir: 'dist',
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
});

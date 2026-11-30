// Builds the REAL side-panel UI as a classic (non-module) script for the standalone web demo.
// Output: demo/app/demo.js + demo/app/demo.css, loaded by demo/index.html. A classic script is used
// because browsers refuse ES modules from file://, and the demo must open by double-click.
// No chrome.* API exists on that page, so the app falls back to the 12 sample ghosts (demo mode).
// Run: npm run build:demo
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'demo/app',
    emptyOutDir: true,
    target: 'es2022',
    cssCodeSplit: false,
    sourcemap: false,
    lib: { entry: 'entrypoints/sidepanel/main.tsx', formats: ['iife'], name: 'HauntedTabsDemo', fileName: () => 'demo.js' },
    rollupOptions: { output: { assetFileNames: 'demo.[ext]' } },
  },
});

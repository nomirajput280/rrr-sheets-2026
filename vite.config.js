import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 4000, outDir: 'dist' },
  worker: { format: 'es' },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.png', 'icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'RRR Sheets 2026',
        short_name: 'RRR Sheets',
        description: 'Free offline office suite by RRR Tech Limited: Docs, Sheets, Slides, Publisher, Base, Developer, Data Compare and AI Hub.',
        theme_color: '#2b5fb8',
        background_color: '#f4f6fb',
        display: 'standalone',
        start_url: './',
        scope: './',
        lang: 'en',
        categories: ['productivity', 'business', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'RRR Docs', url: './#/docs', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Sheets', url: './#/sheets', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Slides', url: './#/slides', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,wasm,json,woff2}'],
        globIgnores: ['downloads/**'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});

import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 4000, outDir: 'dist', rollupOptions: { input: { app: 'app.html' } } },
  worker: { format: 'es' },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.png', 'icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'RRR Office 2026',
        short_name: 'RRR Office',
        description: 'Free offline office suite by RRR Tech Limited: Word, Excel, PowerPoint, Publisher, Access, Developer, Data Compare, OneNote, Outlook, AI Hub and AI Office.',
        theme_color: '#2b5fb8',
        background_color: '#f4f6fb',
        display: 'standalone',
        start_url: './app.html',
        id: '/app.html',
        scope: './',
        lang: 'en',
        categories: ['productivity', 'business', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'RRR Word', url: './app.html#/docs', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Excel', url: './app.html#/sheets', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR PowerPoint', url: './app.html#/slides', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Publisher', url: './app.html#/publisher', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Access', url: './app.html#/base', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Developer', url: './app.html#/developer', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Data Compare', url: './app.html#/compare', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR AI Hub', url: './app.html#/ai', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR AI Office', url: './app.html#/ai-office', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR OneNote', url: './app.html#/notes', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'RRR Outlook', url: './app.html#/outlook', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,wasm,json,woff2}'],
        globIgnores: ['downloads/**', '_worker.js', 'shots/**', 'og-image.png', 'icons/icon-1024.png'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        navigateFallback: null,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});

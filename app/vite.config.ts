/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Exercise images live on jsDelivr (mirror of github.com/yuhonas/free-exercise-db).
// The service worker caches them at runtime so previously seen exercises work offline.
const IMAGE_HOST = 'https://cdn.jsdelivr.net'

// GitHub Pages serves the site under /volt/. Dev, preview and the build all use the same
// base, so local URLs match the live ones.
const BASE = '/volt/'

export default defineConfig({
  base: BASE,
  build: { chunkSizeWarningLimit: 1000 }, // the bundled catalog chunk is intentionally large
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Volt',
        short_name: 'Volt',
        description: 'Gym workouts: exercises, sets, reps and weight.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // app-icon is full-bleed with the mark inside the 80% safe zone, so it works as both
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/app-icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // The bundled catalog JSON is ~1 MB; allow it into the precache.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,json,png,svg,ico,webmanifest,woff2}'],
        navigateFallback: `${BASE}index.html`,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === IMAGE_HOST,
            handler: 'CacheFirst',
            options: {
              cacheName: 'exercise-images',
              expiration: { maxEntries: 1000, maxAgeSeconds: 60 * 60 * 24 * 365 },
              // status 0 = opaque cross-origin <img> responses
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { version } from './version.js'

// https://vite.dev/config/
export default defineConfig({
  // two pages: the game, and the remake's first battle scene at /remake.html
  build: { rollupOptions: { input: { main: 'index.html', remake: 'remake.html' } } },
  // the version number, for src/ui/Version.jsx
  define: { 'import.meta.env.VITE_VERSION': JSON.stringify(version()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        name: 'Tactical RPG',
        short_name: 'Tactical RPG',
        description: 'Grid tactics in the Fire Emblem tradition.',
        theme_color: '#0c0f16',
        background_color: '#0c0f16',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // the music tracks are large (up to ~5.5MB); cache them at runtime on first
        // play rather than blocking install on precaching it
        // .glb is the bodies and moves the figures are made from: without them
        // the installed game could not begin offline
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,glb}'],
        // /remake.html is a page of its own: never precached with the game, and
        // never answered with the game's index.html. Nor are the videos
        globIgnores: ['**/remake*'],
        navigateFallbackDenylist: [/^\/remake/, /^\/compare\//],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tactical-rpg-audio',
              expiration: { maxEntries: 8 },
            },
          },
        ],
      },
    }),
  ],
})

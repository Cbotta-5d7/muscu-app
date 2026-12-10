import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/muscu-app/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Muscu',
        short_name: 'Muscu',
        description: 'Suivi de musculation série par série',
        lang: 'fr',
        start_url: '/muscu-app/',
        scope: '/muscu-app/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F5F2FB',
        theme_color: '#F5F2FB',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/muscu-app/index.html',
        runtimeCaching: [
          {
            // Photos officielles Matrix : affichées par leur URL, gardées en cache pour le hors connexion.
            urlPattern: ({ request, url }) => request.destination === 'image' && !url.pathname.startsWith('/muscu-app/') && !url.hostname.endsWith('github.com'),
            handler: 'CacheFirst',
            options: { cacheName: 'photos-officielles', expiration: { maxEntries: 100 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
})

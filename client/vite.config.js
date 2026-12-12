import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The GitHub Pages build lives under /<repo>/ and has no server.
  const isStatic = env.VITE_STATIC === '1';
  const base = isStatic ? env.VITE_BASE || '/marap/' : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      // Installable web app: manifest, icons, and a service worker that caches the app for offline play.
      VitePWA({
        registerType: 'autoUpdate', // new versions replace the cached app on the next load, no button to press
        injectRegister: false, // registered from src/lib/pwa.js so the UI can offer updates
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'artists/*.webp'],
        manifest: {
          id: base,
          name: 'Bladi Bars · Moroccan Rap Games',
          short_name: 'Bladi Bars',
          description: 'Les jeux du rap marocain : devine le rappeur, complète la rime, quiz Rap IQ et défi du jour.',
          lang: 'fr',
          dir: 'auto',
          start_url: base,
          scope: base,
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait',
          background_color: '#07070a',
          theme_color: '#07070a',
          categories: ['games', 'music', 'entertainment'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          shortcuts: [
            { name: 'Défi du jour', short_name: 'Défi', url: 'daily', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
            { name: 'Tous les jeux', short_name: 'Jeux', url: 'games', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
            { name: 'Artistes', short_name: 'Artistes', url: 'artists', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
          navigateFallback: `${base}index.html`,
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'google-fonts-css' },
            },
            {
              urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
              handler: 'CacheFirst',
              options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
            },
          ],
        },
      }),
    ],
    server: {
      port: 5180, strictPort: true,
      proxy: { '/api': 'http://localhost:4100' },
      fs: { allow: ['..'] }, // the static build reads the content catalog from ../server
    },
    test: { environment: 'happy-dom', include: ['src/**/*.test.js'] },
    build: {
      rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], motion: ['framer-motion'] } } },
    },
  };
});

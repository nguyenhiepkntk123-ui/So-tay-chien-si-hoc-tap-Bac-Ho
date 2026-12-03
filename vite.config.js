import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { handleApiRequest } from './server/apiRouter.js';

function appApiMiddleware() {
  const middleware = async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/')) {
      return next();
    }
    await handleApiRequest(req, res);
  };

  return {
    name: 'sotay-api-middleware',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    appApiMiddleware(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      // Dùng file public/manifest.json chuẩn (copy trực tiếp vào dist/manifest.json)
      manifest: false,
      includeAssets: [
        'manifest.json',
        'army-logo.png',
        'bac-ho-banner.jpg',
        'icons/*.png',
        'unit-activities/*.jpg',
      ],
      workbox: {
        // Lưu cache toàn bộ giao diện, hình ảnh, âm thanh, font và dữ liệu tĩnh trong public/
        globPatterns: [
          '**/*.{js,css,html,ico,png,jpg,jpeg,svg,webp,gif,mp3,wav,ogg,json,woff,woff2}',
        ],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/media/unit-activities/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'unit-activities-media-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url, request }) =>
              request.method === 'GET' &&
              (url.pathname === '/api/bootstrap' || url.pathname === '/api/notebook/overview'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sotay-api-offline-cache',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: false,
  },
});

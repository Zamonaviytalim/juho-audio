import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const isTest = process.env.NODE_ENV === 'test';
  const base = mode === 'e2e'
    ? '/'
    : process.env.BASE_PATH ?? (process.env.GITHUB_ACTIONS && repository ? `/${repository}/` : '/');

  return {
    base,
    plugins: [
    react(),
    VitePWA({
      disable: isTest,
      registerType: 'prompt',
      includeAssets: [
        'images/cover-optimized.webp',
        'images/cover-mockup.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
      ],
      manifest: {
        name: 'Juho va uning hikoyalari — Audio qo‘llanma',
        short_name: 'Juho Audio',
        description: '“Juho va uning hikoyalari” qo‘llanmasidagi 30 ta hikoya uchun audio platforma.',
        lang: 'uz',
        dir: 'ltr',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#f8f2e7',
        theme_color: '#063f49',
        categories: ['education', 'books', 'music'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
        globIgnores: ['**/audio/**', '**/images/cover-original.png'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/audio\//.test(url.pathname),
            handler: 'NetworkOnly',
            options: { cacheName: 'juho-audio-streams' },
          },
        ],
      },
      devOptions: { enabled: !isTest },
    }),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
      css: true,
    },
  };
});

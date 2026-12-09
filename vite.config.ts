import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const isTest = process.env.NODE_ENV === 'test';
  const isBook2 = mode === 'book2';
  const base = mode === 'e2e'
    ? '/'
    : isBook2
      ? process.env.BASE_PATH ?? '/qism-2/'
      : process.env.BASE_PATH ?? (process.env.GITHUB_ACTIONS && repository ? `/${repository}/` : '/');

  return {
    base,
    publicDir: isBook2 ? 'public-2' : 'public',
    build: { outDir: isBook2 ? 'dist/qism-2' : 'dist', emptyOutDir: !isBook2 },
    plugins: [
    react(),
    {
      name: 'book-html',
      transformIndexHtml(htmlText: string) {
        if (!isBook2) return htmlText;
        return htmlText
          .replaceAll("juho-audio-state'", "juho-audio-state-2'")
          .replaceAll('30 ta', '48 ta')
          .replaceAll('Juho va uning hikoyalari — Audio qo‘llanma', 'Juho va uning hikoyalari 2-qism — Audio qo‘llanma');
      },
    },
    VitePWA({
      disable: isTest,
      registerType: 'autoUpdate',
      includeAssets: [
        'images/cover-optimized.webp',
        'images/cover-mockup.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
      ],
      manifest: {
        name: isBook2 ? 'Juho va uning hikoyalari 2-qism — Audio qo‘llanma' : 'Juho va uning hikoyalari — Audio qo‘llanma',
        short_name: isBook2 ? 'Juho Audio 2' : 'Juho Audio',
        description: isBook2 ? '“Juho va uning hikoyalari” 2-qism: 48 ta hikoya uchun audio platforma.' : '“Juho va uning hikoyalari” qo‘llanmasidagi 30 ta hikoya uchun audio platforma.',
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
        navigateFallbackDenylist: isBook2 ? [] : [/^\/qism-2(\/|$)/],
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

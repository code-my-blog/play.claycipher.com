import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      filename: 'sw.js',
      includeAssets: ['icon.svg', 'og-card.jpg', 'privacy.html', 'fonts/*.woff2'],
      manifest: {
        name: 'AstroBubby',
        short_name: 'AstroBubby',
        description:
          'Play interactive Math, Physics, Chemistry, Biology, and English games for Classes 1 to 12.',
        theme_color: '#0B1530',
        background_color: '#0B1530',
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,woff2}'],
      },
    }),
  ],
});

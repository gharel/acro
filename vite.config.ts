/// <reference types="vitest/config" />
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import paquet from './package.json' with { type: 'json' };

// Appli publiée sur GitHub Pages sous /acro/ (spec 021), installable et hors ligne (ADR 0006).
export default defineConfig({
  base: '/acro/',
  define: { __VERSION__: JSON.stringify(paquet.version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Acro',
        short_name: 'Acro',
        description: 'Bibliothèque, pratique et enseignement de l’acroyoga, hors ligne et sans compte.',
        lang: 'fr',
        start_url: '/acro/',
        scope: '/acro/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#953e7c',
        icons: [
          { src: 'icones/acro-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icones/acro-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icones/acro-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
});

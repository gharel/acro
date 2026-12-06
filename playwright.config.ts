import { defineConfig } from '@playwright/test';

// Parcours et accessibilité (spec 021, AGENTS.md) : 320, 390 et 1440 px, sur la construction publiée.
// Tests muets : aucune voix ni aucun son ne sort des haut-parleurs pendant les tests.
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://127.0.0.1:4173/acro/', serviceWorkers: 'block', locale: 'fr-FR', launchOptions: { args: ['--mute-audio'] } },
  projects: [
    { name: '320', use: { viewport: { width: 320, height: 640 }, hasTouch: true } },
    { name: '390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: '1440', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173/acro/', reuseExistingServer: !process.env.CI },
});

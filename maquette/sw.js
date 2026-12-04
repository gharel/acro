// Hors ligne : tous les fichiers de l'appli en cache, servis d'abord depuis le cache.
// Changer VERSION à chaque publication pour que les fichiers soient repris.
const VERSION = 'envol-0.1.0';
const FICHIERS = [
  './', 'index.html', 'styles.css', 'socle-shadcn.css', 'theme.js', 'manifest.webmanifest',
  'js/app.js', 'js/postures.js', 'js/figures.js', 'js/typo.js', 'js/stockage.js', 'js/enchainements.js',
  'polices/inter-latin-wght-normal.woff2', 'polices/inter-latin-ext-wght-normal.woff2',
  'icones/envol.svg', 'icones/envol-192.png', 'icones/envol-512.png', 'icones/apple-touch-icon.png',
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});

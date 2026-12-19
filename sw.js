/* Cache hors ligne : réseau d'abord, cache si pas de réseau. Changer VERSION_CACHE à chaque publication. */
const VERSION_CACHE = 'natq-1.4';
const FICHIERS = [
  './', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'contenus/fr.json', 'contenus/provisoire.json', 'contenus/questions.json', 'donnees/questions-test.json',
  'icones/icone.svg', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION_CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(VERSION_CACHE).then(c => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

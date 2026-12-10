// Change VERSION whenever you edit any app file
const VERSION = 'training-v1';
const FILES = ['./','index.html','styles.css','db.js','app.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('training-') && n !== VERSION).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));

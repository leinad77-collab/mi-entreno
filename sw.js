// =========================================================
// SERVICE WORKER: un "ayudante" que corre en segundo plano.
// Guarda una copia de la app en el teléfono para que abra
// aunque estés sin internet (ej: en un gimnasio sin señal).
// =========================================================

// Si cambias este nombre, el teléfono descarta la copia vieja
const VERSION = 'mi-entreno-v1';

const ARCHIVOS = [
  './',
  './index.html',
  './estilos.css',
  './app.js',
  './manifest.json',
  './icono-180.png',
  './icono-192.png',
  './icono-512.png',
];

// Al instalarse: guarda todos los archivos de la app
self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(VERSION).then(function (cache) { return cache.addAll(ARCHIVOS); })
  );
  self.skipWaiting(); // empieza a funcionar de inmediato
});

// Al activarse: borra copias de versiones anteriores
self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(nombres
        .filter(function (n) { return n !== VERSION; })
        .map(function (n) { return caches.delete(n); }));
    })
  );
  self.clients.claim();
});

// Cada vez que la app pide un archivo:
// 1° intenta bajarlo de internet (así siempre tienes la versión más nueva)
// 2° si no hay internet, usa la copia guardada
self.addEventListener('fetch', function (evento) {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    fetch(evento.request)
      .then(function (respuesta) {
        const copia = respuesta.clone();
        caches.open(VERSION).then(function (cache) { cache.put(evento.request, copia); });
        return respuesta;
      })
      .catch(function () {
        return caches.match(evento.request).then(function (guardada) {
          return guardada || caches.match('./index.html');
        });
      })
  );
});

/* Service worker : met l'appli en cache pour qu'elle marche hors connexion.
   À CHAQUE MISE EN LIGNE, augmente le numéro de CACHE (dico-v2, dico-v3…),
   sinon l'iPhone continue d'afficher l'ancienne version. */
const CACHE = "dico-v28";
const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./cepages.js",
  "./millesimes.js",
  "./art-degustation.js",
  "./exercices.js",
  "./nez.js",
  "./accords.js",
  "./terroirs.js",
  "./elevages.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  // cache: "reload" contourne le cache HTTP du navigateur (GitHub Pages le garde 10 min) :
  // sans ça, la nouvelle version du cache pouvait contenir les anciens fichiers.
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("dico-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache d'abord (l'appli s'ouvre même sans réseau), réseau en secours. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).catch(() => req.mode === "navigate" ? caches.match("./index.html") : Response.error());
    })
  );
});

/* ESP Market : service worker léger.
   - Fichiers statiques (JS, CSS, photos de démo, mascotte) : cache d'abord.
   - Pages publiques : réseau d'abord, dernière version gardée pour la consultation hors connexion.
   - Pages privées (vendeur, compte, admin, suivis, connexion) et API : jamais mises en cache. */
const VERSION = "espm-v2";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const PRIVATE = /^\/(vendeur|compte|admin|suivis|connexion|api)(\/|$)/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.add("/hors-ligne")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || PRIVATE.test(url.pathname)) return;

  if (/^\/(_next\/static|demo|mascotte|boutiques)\//.test(url.pathname) || url.pathname.startsWith("/_next/image")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            // Copier tout de suite : une fois la réponse lue par la page, il serait trop tard.
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/hors-ligne"))),
    );
  }
});

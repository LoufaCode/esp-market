// Seulement les notifications : ce fichier ne garde aucune page en mémoire.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(
    ownSound().then((played) =>
      self.registration.showNotification("ESP Market", {
        body: d.title ?? "Du nouveau pour toi",
        icon: "/icone-192.png",
        tag: d.href,
        renotify: !!d.href,
        data: d.href ?? "/",
        // Deux sons en même temps, c'est moche : le téléphone se tait si le nôtre joue déjà.
        ...(played ? { silent: true } : { vibrate: [70, 60, 70, 60, 180] }),
      }),
    ),
  );
});

/** Un navigateur ne laisse pas choisir le son d'une notification. On le joue donc par une page ouverte, s'il y en a une. */
async function ownSound() {
  const list = await self.clients.matchAll({ type: "window" });
  const page = list.find((c) => c.visibilityState === "visible") ?? list[0];
  if (!page) return false;
  return new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => done(e.data === true);
    setTimeout(() => done(false), 700);
    page.postMessage("son", [port2]);
  });
}

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data, self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      const tab = list.find((c) => new URL(c.url).origin === url.origin);
      if (!tab) return self.clients.openWindow(url.href);
      await tab.focus();
      return tab.navigate(url.href);
    }),
  );
});

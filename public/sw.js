// Seulement les notifications : ce fichier ne garde aucune page en mémoire.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification("ESP Market", { body: d.title ?? "Du nouveau pour toi", icon: "/icone-192.png", tag: d.href, renotify: !!d.href, data: d.href ?? "/" }));
});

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

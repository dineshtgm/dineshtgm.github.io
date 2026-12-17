// Old Wealth Builder location: remove the old offline cache and send the app to /gd-wealth/.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("wealth-builder")) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({type: "window"})) c.navigate("/gd-wealth/");
  })());
});

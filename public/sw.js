// The build injects the exact hashed shell. Never cache API, tokens or callbacks.
const CACHE = "life-shell-__VERSION__";
const staticPaths = new Set(__SHELL__);
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([...staticPaths])),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("life-shell-") && key !== CACHE)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    url.origin !== location.origin ||
    url.search
  )
    return;
  if (
    e.request.mode === "navigate" &&
    ["/", "/app", "/login", "/pricing", "/privacy"].includes(url.pathname)
  ) {
    e.respondWith(
      fetch(e.request).catch(
        async () => (await caches.match("/index.html", { cacheName: CACHE, ignoreVary: true })) || Response.error(),
      ),
    );
  } else if (staticPaths.has(url.pathname) && url.pathname !== "/index.html") {
    e.respondWith(
      caches.match(url.pathname, { cacheName: CACHE, ignoreVary: true }).then((hit) => hit || fetch(e.request)),
    );
  }
});
self.addEventListener("push", (e) => {
  e.waitUntil(
    self.registration.showNotification("LifeSync", {
      body: "Time for your check-in.",
      tag: "life-check-in",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window" });
      const found = wins.find((w) => new URL(w.url).pathname === "/app");
      if (found) await found.focus();
      else await self.clients.openWindow("/app");
    })(),
  );
});

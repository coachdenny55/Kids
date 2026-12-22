// Keeps the hub and every app working offline. Network first so new versions
// show up, cache as the fallback. The list of files comes from apps.js.
importScripts("apps.js");
const CACHE = "kids-hub-v" + self.CACHE_VERSION;
const FILES = [...new Set(self.SHARED_FILES.concat(self.APPS.map((a) => "./" + a.file), (self.SOUND_FILES || []).concat(self.ART_FILES || []).map((f) => "./" + f)))];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // Recordings never change under the same name, so play the kept copy right away
  // instead of waiting on a slow or dropping connection (car rides).
  if (new URL(e.request.url).pathname.includes("/sounds/")) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request)).then((m) => m || fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && new URL(e.request.url).origin === location.origin) {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return r;
    }).catch(() =>
      caches.match(e.request, { ignoreSearch: true }).then((m) =>
        m || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())
      )
    )
  );
});

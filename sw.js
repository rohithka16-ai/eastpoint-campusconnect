
const CACHE_NAME = "campusconnect-shell-v3";

const SUPABASE_CDN =
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

const APP_SHELL = [
  "/eastpoint-campusconnect/",
  "/eastpoint-campusconnect/index.html",
  "/eastpoint-campusconnect/manifest.webmanifest",
  "/eastpoint-campusconnect/campusconnect-192.png",
  "/eastpoint-campusconnect/campusconnect-512.png",
  "/eastpoint-campusconnect/campusconnect-splash.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("campusconnect-shell-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  // Cache the Supabase library after it loads online.
  if (url.href === SUPABASE_CDN) {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();

        caches.open(CACHE_NAME).then(cache =>
          cache.put(request, copy)
        );

        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || Response.error();
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();

        caches.open(CACHE_NAME).then(cache =>
          cache.put(request, copy)
        );
      }

      return response;
    }).catch(async () => {
      const cached = await caches.match(request);

      if (cached) return cached;

      if (request.mode === "navigate") {
        return (
          await caches.match(
            "/eastpoint-campusconnect/"
          )
        ) || Response.error();
      }

      return Response.error();
    })
  );
});

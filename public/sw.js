const CACHE = "symbolcomm-shell-v2";
const CUSTOM_SYMBOLS = [
  "again", "all-done", "angry", "apple", "baby", "ball", "banana", "bathroom", "bed", "big",
  "blanket", "blocks", "book", "bye", "car", "close", "cold", "come", "computer", "cookie",
  "cracker", "crayon", "dad", "down", "drink", "eat", "excited", "family", "feel", "friend",
  "get", "give", "go", "good", "happy", "help", "hi", "home", "hot", "hurt", "i", "in",
  "juice", "kitchen", "like", "listen", "little", "love", "milk", "mine", "mom", "more",
  "need", "no", "now", "off", "on", "open", "out", "outside", "phone", "play", "please",
  "quiet", "read", "room", "sad", "sandwich", "scared", "school", "see", "shoes", "sick",
  "sit", "sleep", "snack", "sorry", "stop", "store", "swing", "teacher", "thank-you",
  "tired", "toy", "up", "wait", "walk", "want", "wash", "water", "we", "wow", "yes", "yogurt", "you",
];
const PRECACHE = [
  "/",
  "/dashboard",
  "/builder",
  "/modules",
  "/admin",
  "/privacy",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  ...CUSTOM_SYMBOLS.map((id) => `/symbols/custom/${id}.webp`),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const response = await fetch(url, { cache: "reload" });
            if (response.ok) await cache.put(url, response);
          } catch {
            // A missing precache item should not block install.
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/symbols/") || url.pathname.startsWith("/_next/static") || url.pathname.endsWith(".png")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        return cached || (await caches.match("/dashboard")) || new Response("Offline", { status: 503 });
      }),
  );
});

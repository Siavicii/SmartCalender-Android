const CACHE_NAME = "smartcal-pwa-v84.20-r1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/app.css",
  "./js/calendar-core.js",
  "./js/holidays-data.js",
  "./js/i18n-data.js",
  "./js/settings-store.js",
  "./js/sanitize.js",
  "./js/world-data.js",
  "./js/ai-notes.js",
  "./js/horoscope.js",
  "./js/dynamic-icon.js",
  "./js/happy-occasions.js",
  "./js/location.js",
  "./js/festive-theme.js",
  "./js/weather.js",
  "./js/boot.js",
  "./js/splash.js",
  "./js/app.js",
  "./js/gcal-sync.js","./js/ui-engines.js","./js/fal-bank.js","./js/system-ui.js","./js/card-tools.js","./js/market.js",
  "./js/prosuite.js",
  "./manifest.json",
  "./version.json",
  "./icon-192.png",
  "./icon-512.png",
  "./fonts/Vazirmatn-Regular.woff2",
  "./fonts/Vazirmatn-Bold.woff2"
];
const OPTIONAL_ASSETS = ["./holidays.json", "./daily_fal.json"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(c =>
      Promise.allSettled([...ASSETS, ...OPTIONAL_ASSETS].map(u => c.add(u).catch(() => {})))
    )
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim()).then(() =>
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
        clients.forEach(client => client.postMessage({ type: "SW_UPDATED", cache: CACHE_NAME }));
      })
    )
  );
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  // Dynamic data JSONs: network-first with fast cache fallback
  const isDynamicJson = url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/css/app.css") ||
    url.pathname.endsWith("/js/app.js") ||
    url.pathname.endsWith("/js/prosuite.js") ||
    url.pathname.endsWith("/version.json") ||
    url.pathname.endsWith("/holidays.json") ||
    url.pathname.endsWith("/daily_fal.json");

  if (isDynamicJson) {
    e.respondWith(
      fetch(e.request, { cache: "no-cache" })
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }

  // Static app shell, CSS, JS, fonts, icons: Stale-While-Revalidate for instant boot
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      const networkFetch = fetch(e.request)
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

self.addEventListener("notificationclick", e => {
  const n = e.notification;
  const isStatusNotif = n && n.tag === "smartcal-daily-status";
  const title = n.title;
  const opts = {
    body: n.body,
    icon: n.icon,
    badge: n.badge,
    tag: n.tag,
    renotify: false,
    silent: true,
    requireInteraction: true
  };
  n.close();
  e.waitUntil(
    Promise.all([
      isStatusNotif ? self.registration.showNotification(title, opts).catch(() => {}) : Promise.resolve(),
      clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
        for (const client of list) {
          if ("focus" in client) return client.focus();
        }
        if (clients.openWindow) return clients.openWindow("./");
      })
    ])
  );
});

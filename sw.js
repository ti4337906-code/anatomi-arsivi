const CACHE_NAME = "anatomi-atlas-v4";
const CORE_ASSETS = [
  "./",
  "index.html",
  "damar_agaci.html",
  "tum_kartlar.html",
  "el_yazisi_notlar.html",
  "01_cor_et_pericardium.html",
  "02_arteriae_capitis_et_colli.html",
  "03_arteriae_thoracis_et_membri_superioris.html",
  "04_arteriae_abdominis_et_vena_portae.html",
  "05_vasa_pelvis.html",
  "06_vasa_membri_inferioris.html",
  "07_venae_capitis_colli_et_thoracis.html",
  "08_cavitas_nasi_et_sinus_paranasales.html",
  "09_mediastinum_et_paries_thoracis.html",
  "10_larynx.html",
  "11_trachea_et_pulmones.html",
  "12_hepar.html",
  "13_paries_abdominis.html",
  "styles.css",
  "cards_data.js",
  "clinical_notes.js",
  "vascular_tree.js",
  "srs_sync.js",
  "app.js",
  "manifest.webmanifest",
  "icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(CORE_ASSETS.map(url => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Media WebPs: cache-first for instant dissection hall speed
  if (url.pathname.includes("/media/")) {
    event.respondWith(
      caches.match(req).then(cached => {
        if (cached) return cached;
        return fetch(req).then(resp => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // App shell HTML/JS/CSS: network-first with instant offline fallback
  event.respondWith(
    fetch(req)
      .then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});

self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type !== "PRECACHE_MEDIA" || !Array.isArray(data.urls)) return;
  const urls = data.urls;
  const client = event.source;
  (async () => {
    const cache = await caches.open(CACHE_NAME);
    let done = 0;
    const total = urls.length;
    const batchSize = 10;
    for (let i = 0; i < total; i += batchSize) {
      const slice = urls.slice(i, i + batchSize);
      await Promise.all(
        slice.map(async u => {
          try {
            const hit = await cache.match(u);
            if (!hit) {
              const r = await fetch(u);
              if (r && r.ok) await cache.put(u, r);
            }
          } catch (e) {}
          done++;
        })
      );
      if (client) {
        client.postMessage({ type: "PRECACHE_PROGRESS", done, total });
      }
    }
    if (client) {
      client.postMessage({ type: "PRECACHE_DONE", done, total });
    }
  })();
});

const CACHE_NAME = 'teleprompter-offline-v2';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './teleprompter-favicon.ico',
  './css/style_v=0.6.1.css',
  './css/added-style.css',
  './js/jquery.timer.js',
  './js/jquery.cookie.js',
  './js/jscolor.js',
  './js/speech.js',
  './js/script_v=0.6.2.js',
  './code.jquery.com/jquery-1.10.1.min.js',
  './code.jquery.com/ui/1.10.3/jquery-ui.js',
  './code.jquery.com/ui/1.10.3/themes/redmond/jquery-ui.css',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_inset-hard_100_fcfdfd_1x100.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_inset-hard_100_f5f8f9_1x100.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_gloss-wave_55_5c9ccc_500x100.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_glass_85_dfeffc_1x400.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_glass_75_d0e5f5_1x400.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_flat_55_fbec88_40x100.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_469bdd_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_d8e7f3_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_6da8d5_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_217bc0_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_f9bd01_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_2e83ff_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-icons_cd0a0a_256x240.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_flat_0_aaaaaa_40x100.png',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/animated-overlay.gif',
  './code.jquery.com/ui/1.10.3/themes/redmond/images/ui-bg_glass_95_fef1ec_1x400.png',
  './fonts.googleapis.com/css/family=Open+Sans_400,600,700,800,300.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache each file individually so a missing optional asset never aborts the install
      await Promise.allSettled(
        ASSETS_TO_CACHE.map((url) =>
          fetch(url).then((res) => {
            if (res.ok) return cache.put(url, res);
          })
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(event.request)
        .then((networkResponse) => {
          // Dynamically cache any extra font/asset files fetched during normal use
          if (networkResponse && networkResponse.ok && event.request.method === 'GET') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => {
          // If navigating offline (e.g. launching the PWA icon), always serve index.html
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
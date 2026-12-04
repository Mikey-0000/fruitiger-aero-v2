// AERO OS service worker: works offline after the first visit.
// Pages and code use network-first (so updates arrive); images and fonts use cache-first.

const VERSION = "aero-v4.4.4";

const CORE = ["./", "index.html", "manifest.webmanifest", "css/v2.css", "css/glam.css", "css/os.css", "css/controls.css", "css/os2.css", "css/glass2.css", "css/mind.css", "css/space.css", "css/v3.css", "css/gov.css", "css/mobile.css", "css/pod.css", "pod.html", "js/pod-shell.js", "js/aero-cursor.js", "js/pod-store.js", "pod.webmanifest", "css/lumen.css", "css/welcome.css", "css/intro.css", "css/fxlab.css", "css/banner.css", "css/app-light.css", "css/app-mobile.css"];

self.addEventListener("install", event => {

    event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));

});

self.addEventListener("activate", event => {

    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );

});

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

    const isAsset = /\.(webp|png|jpe?g|svg|woff2?|mp3|ogg)$/i.test(request.url);

    event.respondWith(

        isAsset

            ? caches.match(request).then(hit => hit || fetch(request).then(response => {

                const copy = response.clone();

                caches.open(VERSION).then(cache => cache.put(request, copy));

                return response;

            }))

            : fetch(request, { cache: "no-cache" }).then(response => {

                const copy = response.clone();

                caches.open(VERSION).then(cache => cache.put(request, copy));

                return response;

            }).catch(() => caches.match(request).then(hit => hit || caches.match("index.html")))

    );

});


'use strict';

/* =========================================
   EXPEDITION RADIO
   V1.0 - ONLINE EDITION
   Progressive Web App Service Worker
   ========================================= */

/* CACHE CONFIGURATION */

const CACHE_PREFIX = 'expedition-radio-';
const CACHE_VERSION = 'v1.0.0';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

/* ESSENTIAL APPLICATION FILES */

const CORE_FILES = [

    './',
    './index.html',
    './style.css',
    './data.js',
    './app.js',
    './manifest.webmanifest'

];

/* OPTIONAL APPLICATION ASSETS */

const OPTIONAL_FILES = [

    './icons/icon-192.png',
    './icons/icon-512.png'

];

/* =========================================
   SERVICE WORKER INSTALLATION
   ========================================= */

self.addEventListener('install', event => {

    event.waitUntil(

        (async () => {

            const cache = await caches.open(
                CACHE_NAME
            );

            await cache.addAll(

                CORE_FILES.map(

                    path => new Request(
                        path,
                        { cache: 'reload' }
                    )

                )

            );

            /* Optional icons will not prevent
               installation if they are missing. */

            await Promise.allSettled(

                OPTIONAL_FILES.map(

                    path => cache.add(

                        new Request(
                            path,
                            { cache: 'reload' }
                        )

                    )

                )

            );

            await self.skipWaiting();

        })()

    );

});

/* =========================================
   REMOVE OUTDATED APPLICATION CACHES
   ========================================= */

self.addEventListener('activate', event => {

    event.waitUntil(

        (async () => {

            const names = await caches.keys();

            await Promise.all(

                names

                    .filter(name =>

                        name.startsWith(CACHE_PREFIX)

                        && name !== CACHE_NAME

                    )

                    .map(name =>

                        caches.delete(name)

                    )

            );

            await self.clients.claim();

        })()

    );

});

/* =========================================
   APPLICATION REQUEST HANDLING
   ========================================= */

self.addEventListener('fetch', event => {

    const request = event.request;
    const url = new URL(request.url);

    /* Ignore non-GET requests */

    if (request.method !== 'GET') {
        return;
    }

    /* Never intercept external SDR receivers,
       radio directories or live audio streams. */

    if (url.origin !== self.location.origin) {
        return;
    }

    /* Do not intercept unrelated websites
       hosted on the same GitHub Pages domain. */

    if (

        !url.href.startsWith(
            self.registration.scope
        )

    ) {
        return;
    }

    /* Never cache streaming media or
       partial-content audio requests. */

    if (

        request.destination === 'audio'

        || request.destination === 'video'

        || request.headers.has('range')

    ) {
        return;
    }

    /* Page navigation: network first,
       cached application when offline. */

    if (request.mode === 'navigate') {

        event.respondWith(

            networkFirst(request)

        );

        return;

    }

    /* Local application assets:
       network first, cached fallback. */

    const allowedFiles = [

        ...CORE_FILES,
        ...OPTIONAL_FILES

    ].map(

        path => new URL(
            path,
            self.registration.scope
        ).pathname

    );

    if (allowedFiles.includes(url.pathname)) {

        event.respondWith(

            networkFirst(request)

        );

    }

});

/* =========================================
   NETWORK-FIRST CACHE STRATEGY
   ========================================= */

async function networkFirst(request) {

    const cache = await caches.open(
        CACHE_NAME
    );

    try {

        const response = await fetch(

            request,

            { cache: 'no-cache' }

        );

        /* Only store valid complete responses. */

        if (

            response.ok

            && response.status === 200

            && response.type === 'basic'

        ) {

            try {

                await cache.put(

                    request,
                    response.clone()

                );

            } catch {

                /* Storage errors must not
                   interrupt normal operation. */

            }

        }

        if (!response.ok) {

            const cached = await cache.match(
                request
            );

            if (cached) {
                return cached;
            }

        }

        return response;

    } catch {

        /* Use the cached file when offline. */

        const cached = await cache.match(
            request
        );

        if (cached) {
            return cached;
        }

        /* Recover the main interface
           when navigating offline. */

        if (request.mode === 'navigate') {

            const fallback = await cache.match(
                './index.html'
            );

            if (fallback) {
                return fallback;
            }

        }

        return new Response(

            'Expedition Radio: resource unavailable offline.',

            {

                status: 503,

                headers: {

                    'Content-Type':
                        'text/plain; charset=utf-8'

                }

            }

        );

    }

}

/* =========================================
   FUTURE APPLICATION UPDATE SUPPORT
   ========================================= */

self.addEventListener('message', event => {

    if (

        event.data

        && event.data.type === 'SKIP_WAITING'

    ) {

        event.waitUntil(
            self.skipWaiting()
        );

    }

});

/* =========================================
   END EXPEDITION SERVICE WORKER
   ========================================= */

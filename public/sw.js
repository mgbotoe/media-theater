const CACHE_NAME = "cinevault-v3-redesign";

self.addEventListener("install", (event) => {
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches.keys().then((keys) =>
			Promise.all(
				keys
					.filter((key) => key !== CACHE_NAME)
					.map((key) => caches.delete(key)),
			),
		),
	);
	self.clients.claim();
});

self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);

	// Network-first for everything except images
	// This prevents stale JS chunks from being served during development
	if (url.hostname === "image.tmdb.org") {
		event.respondWith(
			caches.match(event.request).then((cached) => {
				if (cached) return cached;
				return fetch(event.request).then((response) => {
					if (response.ok) {
						const clone = response.clone();
						caches.open(CACHE_NAME).then((cache) =>
							cache.put(event.request, clone),
						);
					}
					return response;
				});
			}),
		);
		return;
	}

	// Network-first for all other requests
	event.respondWith(
		fetch(event.request).catch(() =>
			caches.match(event.request).then((cached) =>
				cached || new Response("Offline", { status: 503 }),
			),
		),
	);
});

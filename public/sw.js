const CACHE_NAME = "cinevault-v1";
const STATIC_ASSETS = ["/", "/manifest.json"];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)),
	);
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

	// Network-first for API routes
	if (url.pathname.startsWith("/api/")) {
		event.respondWith(
			fetch(event.request).catch(
				() => new Response(JSON.stringify({ error: "offline" }), {
					headers: { "Content-Type": "application/json" },
				}),
			),
		);
		return;
	}

	// Cache-first for static assets
	event.respondWith(
		caches.match(event.request).then((cached) => {
			if (cached) return cached;
			return fetch(event.request).then((response) => {
				if (
					response.ok &&
					(url.pathname.match(/\.(js|css|png|jpg|svg|woff2?)$/) ||
						url.hostname === "image.tmdb.org")
				) {
					const clone = response.clone();
					caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
				}
				return response;
			});
		}),
	);
});

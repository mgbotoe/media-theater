import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// ── Rate Limiting (API routes) ───────────────────────────────────────
const API_RATE_LIMIT = 60; // requests per minute for general API routes
const apiCounts = new Map<string, { count: number; resetAt: number }>();

if (typeof setInterval !== "undefined") {
	setInterval(() => {
		const now = Date.now();
		for (const [key, val] of apiCounts) {
			if (now > val.resetAt) apiCounts.delete(key);
		}
	}, 60_000).unref?.();
}

function getIp(request: NextRequest): string {
	const forwarded = request.headers.get("x-forwarded-for");
	return forwarded ? forwarded.split(",")[0].trim() : "unknown";
}

function isRateLimited(ip: string): boolean {
	const now = Date.now();
	const entry = apiCounts.get(ip);

	if (entry && now < entry.resetAt) {
		if (entry.count >= API_RATE_LIMIT) return true;
		entry.count++;
	} else {
		apiCounts.set(ip, { count: 1, resetAt: now + 60_000 });
	}
	return false;
}

// ── Security Headers ─────────────────────────────────────────────────
const securityHeaders: Record<string, string> = {
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
	"X-XSS-Protection": "1; mode=block",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

// CSP — permissive enough for TMDB images + YouTube embeds + inline styles from Tailwind
const cspDirectives = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline' 'unsafe-eval'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' blob: data: https://image.tmdb.org https://s4.anilist.co",
	"font-src 'self'",
	"connect-src 'self' https://api.themoviedb.org https://api.mdblist.com https://api.trakt.tv https://torrentio.strem.fun https://api.real-debrid.com https://api.anthropic.com",
	"frame-src https://www.youtube-nocookie.com",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
].join("; ");

// ── CORS ─────────────────────────────────────────────────────────────
function applyCors(request: NextRequest, response: NextResponse): void {
	const origin = request.headers.get("origin");
	// Same-origin requests (no origin header) or requests from our own domain
	if (!origin) return;

	const url = new URL(request.url);
	if (origin === url.origin) {
		response.headers.set("Access-Control-Allow-Origin", origin);
		response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
		response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
	}
}

// ── Proxy Handler ────────────────────────────────────────────────────
export function proxy(request: NextRequest): NextResponse {
	const { pathname } = request.nextUrl;
	const isApiRoute = pathname.startsWith("/api/");

	// Handle CORS preflight for API routes
	if (isApiRoute && request.method === "OPTIONS") {
		const origin = request.headers.get("origin");
		const url = new URL(request.url);
		if (origin === url.origin) {
			return new NextResponse(null, {
				status: 204,
				headers: {
					"Access-Control-Allow-Origin": origin,
					"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
					"Access-Control-Allow-Headers": "Content-Type, Authorization",
					"Access-Control-Max-Age": "86400",
				},
			});
		}
		return new NextResponse(null, { status: 204 });
	}

	// Rate limit API routes (AI routes have their own stricter limiter)
	if (isApiRoute && !pathname.startsWith("/api/ai/")) {
		const ip = getIp(request);
		if (isRateLimited(ip)) {
			return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
		}
	}

	// Build response
	const response = NextResponse.next();

	// Apply security headers to all responses
	for (const [key, value] of Object.entries(securityHeaders)) {
		response.headers.set(key, value);
	}
	response.headers.set("Content-Security-Policy", cspDirectives);

	// Apply CORS to API routes
	if (isApiRoute) {
		applyCors(request, response);
	}

	return response;
}

export const config = {
	matcher: [
		// Match all routes except static files and image optimization
		"/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.json|icons/).*)",
	],
};

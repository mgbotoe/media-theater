import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/** Simple rate limiter — tracks requests per IP in memory */
const requestCounts = new Map<string, { count: number; resetAt: number }>();

import { AI_RATE_LIMIT_PER_MINUTE } from "@/lib/config";

const MAX_REQUESTS_PER_MINUTE = AI_RATE_LIMIT_PER_MINUTE;

// Periodic cleanup of expired entries (every 60s)
if (typeof setInterval !== "undefined") {
	setInterval(() => {
		const now = Date.now();
		for (const [key, val] of requestCounts) {
			if (now > val.resetAt) requestCounts.delete(key);
		}
	}, 60_000).unref?.();
}

/** Validate AI route requests — rate limit by IP */
export function validateAiRequest(request: NextRequest): NextResponse | null {
	const forwarded = request.headers.get("x-forwarded-for");
	const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
	const now = Date.now();
	const entry = requestCounts.get(ip);

	if (entry && now < entry.resetAt) {
		if (entry.count >= MAX_REQUESTS_PER_MINUTE) {
			return NextResponse.json(
				{ error: "Too many AI requests. Please wait a moment." },
				{ status: 429 },
			);
		}
		entry.count++;
	} else {
		requestCounts.set(ip, { count: 1, resetAt: now + 60_000 });
	}

	return null;
}

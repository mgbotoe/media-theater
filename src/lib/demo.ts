/**
 * Demo / public view mode.
 *
 * Two ways to enter:
 * 1. `/share/*` route prefix — this is the canonical share URL. Dina sends
 *    `/share/stats` or `/share/stats/year/2025` to anyone; they see her data
 *    without logging in.
 * 2. `?demo=1` URL param — legacy / dev testing flag. Sets sessionStorage so
 *    the flag survives in-session navigation.
 *
 * In demo mode:
 * - `useAuth` returns a synthetic logged-in state (username="madina") so
 *   auth-gated UIs render instead of showing "Connect Trakt" prompts.
 * - Data contexts (diary, tv-progress) load from `/demo-snapshot.json`
 *   instead of localStorage (see diary-context etc.).
 * - Write actions (diary form submits, vote session creation) still no-op —
 *   the fake token can't hit Trakt.
 *
 * Real viewer data lives in `public/demo-snapshot.json`. Dina generates it
 * by running the export script in `scripts/export-demo-snapshot.md`.
 *
 * Her personal in-house use: just hit `/stats`, `/stats/year/2025`, etc.
 * without the `/share/` prefix — normal auth flow runs, her real Trakt
 * session loads. `/share/*` and bare routes don't collide.
 */

const SS_KEY = "cinevault-demo-mode";
const SHARE_PREFIX = "/share";

export const DEMO_USER = {
	userId: 1,
	username: "madina",
	displayName: "Madina Gbotoe",
};

/** True when current URL is under /share/*. Cheap pure check. */
function isSharePath(): boolean {
	if (typeof window === "undefined") return false;
	try {
		const p = window.location.pathname;
		return p === SHARE_PREFIX || p.startsWith(`${SHARE_PREFIX}/`);
	} catch {
		return false;
	}
}

/** Read demo mode — /share/* prefix takes priority, then URL param, then sessionStorage. */
export function isDemoMode(): boolean {
	if (typeof window === "undefined") return false;
	try {
		// /share/* URLs are canonical demo links — always on.
		if (isSharePath()) {
			window.sessionStorage.setItem(SS_KEY, "1");
			return true;
		}

		const url = new URL(window.location.href);
		const q = url.searchParams.get("demo");
		if (q === "1") {
			window.sessionStorage.setItem(SS_KEY, "1");
			return true;
		}
		if (q === "0") {
			window.sessionStorage.removeItem(SS_KEY);
			return false;
		}
		return window.sessionStorage.getItem(SS_KEY) === "1";
	} catch {
		return false;
	}
}

/** Clear demo flag and navigate home — used by the "Exit demo" link in the banner. */
export function exitDemoMode() {
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.removeItem(SS_KEY);
		// If we're on /share/* bounce to bare root so auth flow runs normally.
		if (isSharePath()) {
			window.location.href = "/";
		}
	} catch {
		// ignore
	}
}

export interface DemoSnapshot {
	diary: unknown[];
	tvProgress: unknown[];
	listSnapshots: unknown[];
	generatedAt: string | null;
}

const EMPTY_SNAPSHOT: DemoSnapshot = {
	diary: [],
	tvProgress: [],
	listSnapshots: [],
	generatedAt: null,
};

let snapshotCache: DemoSnapshot | null = null;

/** Fetch the demo snapshot once, cache the result. Returns empty on failure. */
export async function loadDemoSnapshot(): Promise<DemoSnapshot> {
	if (snapshotCache) return snapshotCache;
	if (typeof window === "undefined") return EMPTY_SNAPSHOT;
	try {
		const res = await fetch("/demo-snapshot.json", { cache: "force-cache" });
		if (!res.ok) return EMPTY_SNAPSHOT;
		const data = (await res.json()) as DemoSnapshot;
		snapshotCache = data;
		return data;
	} catch {
		return EMPTY_SNAPSHOT;
	}
}

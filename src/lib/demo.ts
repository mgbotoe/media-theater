/**
 * Demo / public view mode.
 *
 * Triggered by `?demo=1` URL param — sets sessionStorage so the flag survives
 * in-session navigation. Exit via `/?demo=0` or the "Exit demo" link.
 *
 * In demo mode:
 * - `useAuth` returns a synthetic logged-in state (username="madina") so
 *   auth-gated UIs render instead of showing "Connect Trakt" prompts.
 * - Data contexts (diary, tv-progress, list-snapshots) load from
 *   `/demo-snapshot.json` instead of localStorage (see diary-context etc.).
 * - Write actions (diary form submits, vote session creation) still no-op —
 *   the fake token can't hit Trakt.
 *
 * Real viewer data lives in `public/demo-snapshot.json`. Dina generates it
 * by running the export script in `scripts/export-demo-snapshot.md`.
 */

const SS_KEY = "cinevault-demo-mode";

export const DEMO_USER = {
	userId: 1,
	username: "madina",
	displayName: "Madina Gbotoe",
};

/** Read demo mode — URL param takes priority, else sessionStorage. */
export function isDemoMode(): boolean {
	if (typeof window === "undefined") return false;
	try {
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

/** Clear demo flag — used by the "Exit demo" link in the banner. */
export function exitDemoMode() {
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.removeItem(SS_KEY);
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

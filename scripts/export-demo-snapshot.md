# Export demo snapshot

Generates `public/demo-snapshot.json` from your current localStorage so the
public `?demo=1` view renders your real CineVault data without anyone having
to log in.

## Quick version — run in browser DevTools

1. Open CineVault at `http://localhost:3000` (or prod) while logged in.
2. Open DevTools → Console.
3. Paste and run:

```js
(() => {
  const KEYS = {
    diary: "cinevault-diary",
    tvProgress: "cinevault-tv-progress",
    listSnapshots: "cinevault-list-snapshots",
  };
  const read = (k) => {
    try { return JSON.parse(localStorage.getItem(k) || "[]"); }
    catch { return []; }
  };
  const snapshot = {
    diary: read(KEYS.diary),
    tvProgress: read(KEYS.tvProgress),
    listSnapshots: read(KEYS.listSnapshots),
    generatedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "demo-snapshot.json";
  a.click();
  URL.revokeObjectURL(url);
  console.log("Exported:", {
    diary: snapshot.diary.length,
    tvProgress: snapshot.tvProgress.length,
    listSnapshots: snapshot.listSnapshots.length,
  });
})();
```

4. Save the downloaded file to `public/demo-snapshot.json`.
5. Commit. Demo viewers hitting `?demo=1` now see your data.

## How it's used

`src/lib/demo.ts` fetches `/demo-snapshot.json` whenever demo mode is active.
Auth reports `isDemo: true` + a synthetic `madina` user, so pages that were
gated on "Connect Trakt" now render normally.

## Refreshing

Re-run the export whenever you want to reflect recent watches. No CI hook —
this is a manual snapshot, by design (it's a portfolio artifact, not
real-time).

## What's NOT included

- OAuth tokens (stays on your device only).
- Private settings (dismissed shows etc.) — those are session-scoped.
- Real-Debrid availability — that's query-time, not persisted.

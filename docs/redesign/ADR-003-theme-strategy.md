# ADR-003: Theme strategy — dark-first rehaul, light theme redesigned in final phase

**Status:** Accepted (2026-04-18)
**Context:** Cinematic rehaul (branch `redesign/cinematic-rehaul`)

## Context

CineVault ships two themes via `next-themes`:
- **Night Screening** (dark) — current production default-ish, tokens in `[data-theme="dark"]`
- **Matinee** (light) — default when no preference, tokens at `:root`

The cinematic redesign prototype (`C:\Workspace\agents\dev-agent\.tmp\cinevault\styles.css`) is dark-only. Designing both themes in Phase 1 risks churn (two coupled designs competing for attention). Shipping dark-only and queuing light for later leaves visible brand inconsistency.

## Decision

**Dual-theme rehaul, but phased:**

1. **Phase 1** — swap Night Screening tokens to new editorial noir. Matinee tokens left untouched. App remains fully functional in both themes throughout the transition (dark looks new, light looks old).
2. **Phase 9** — Matinee redesigned from scratch per the new system's rules (same accents, same type, different ground tone). Both themes now reflect the cinematic redesign.
3. **Phase 10** — merge. PR contains both themes in their final state; no user ever sees a half-redesigned experience in production.

**Matinee (light) design rules (Phase 9):**
- Ground: warm paper-cream `#f5efe7`-ish (warmer than the current `#faf5f0`)
- Text: deep editorial ink `#1a1a1e`, not true black (softer, film-noir-paper feel)
- Accents: same `--brand` (ember) and `--live` (signal-teal) oklch values — they remain legible on cream
- Ink ramp: inverted from dark, but using warm-leaning greys not cool
- Grain overlay: `mix-blend-mode: soft-light` at 3% opacity (dark theme uses `overlay` at 6%)
- Shadows: warmer sepia-tinted drop shadows, not blue-grey

**Dark theme token values (Phase 1):** see `src/app/globals.css` rewrite. Warm-neutral ink on noir ground per prototype.

## Transition safety

- `next-themes` uses `suppressHydrationWarning` on `<html>`; swapping tokens doesn't break hydration
- Tokens are ADDED / VALUES CHANGED in globals.css; no token names deleted during Phase 1 (aliases preserve migration safety)
- Font swap is orthogonal (both themes pick up Fraunces/Inter/JBM simultaneously in Phase 1)
- Service worker cache bust required in Phase 10 — bump version constant or query param so returning users force-reload CSS

## Consequences

**Wins:**
- No half-designed production state visible to users (everything lands in one merge)
- Matinee gets proper editorial treatment, not just an inversion of dark
- Phase 1 isn't blocked on Matinee design exploration

**Costs:**
- During Phase 1-8 development, dev-time Matinee will look inconsistent with new dark. Acceptable (dev only, not production)
- Matinee is the last major design work before merge — schedule pressure risk. Mitigation: ADR + sample wireframe drafted before Phase 9 starts

## Verification

Phase 1 exit criteria:
- Toggle theme on homepage/stats/title — dark renders new tokens, Matinee renders old tokens, neither is broken
- `[data-theme="dark"]` block updated; `:root` block untouched

Phase 9 exit criteria:
- Toggle theme on every route in the app — both themes render the new system, no z-index or contrast issues
- Grain overlay works on both (`overlay` dark, `soft-light` light)

Phase 10 exit criteria:
- SW version bumped, confirmed via Network tab (304 → 200 on refresh after version change)
- Full Playwright e2e in both themes

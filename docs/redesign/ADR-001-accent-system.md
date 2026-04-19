# ADR-001: Accent system — one brand, one semantic

**Status:** Accepted (2026-04-18)
**Context:** Cinematic rehaul (branch `redesign/cinematic-rehaul`)

## Context

The pre-rehaul app uses 6+ unguided accent colors: `--accent-red`, `--accent-gold`, `--accent-purple`, `--accent-teal`, plus rating colors (`--rating-great/good/meh/bad`) and per-provider streaming brand colors. The design critique (`docs/redesign/Design Critique.html`) identified this as the root cause of the "no design spine" problem: every page introduces a new accent, nothing governs when each is used.

## Decision

**Exactly two accents govern the entire UI:**

- `--brand` = ember `oklch(0.62 0.17 30)` — warm red-orange
- `--brand-ink` = softened ember `oklch(0.78 0.12 35)` — brand-tinted text on dark
- `--live` = signal-teal `oklch(0.78 0.1 190)` — cool cyan

**`--brand` usage (exclusive):**
- Primary CTAs (buy/open/confirm)
- Wordmark italic letter (`Cine*Vault*`)
- "Current context" indicators (active nav underline, active slide pip)
- Italic emphasis in editorial headlines (`<em>` inside `.serif`)
- Arc tracker: canon episode fill (replaces retired `--accent-purple`)

**`--live` usage (exclusive):**
- Streamable/RD-available badges (both mechanisms — zap glyph distinguishes RD)
- "Now chip" pulsing dot
- Any indicator that something is available to watch right now

**Everything else:** ink-grey ramp (`--ink`, `--ink-2`, `--ink-dim`, `--ink-faint`, `--ink-whisper`, `--rule`, `--rule-2`, `--panel`, `--panel-2`, `--bg`, `--bg-2`).

## Retired tokens

- `--accent-gold` + `--accent-gold-glow` — deleted. Call sites migrate to ink-grey or brand per context.
- `--accent-purple` + `--accent-purple-glow` — deleted. Arc tracker canon → `--brand`. Stats eyebrows → ink-grey.
- Provider-specific brand colors (Netflix red, Max blue, etc.) — retained ONLY for provider logos in `streaming-badge.tsx`. They do not leak into chrome.

## Scoped exceptions

**Rating colors in score-ring contexts only.** `--rating-great/good/meh/bad` (teal/green/gold/red) remain as tokens, used exclusively in:
- `src/components/ui/score-ring.tsx`
- `src/components/media/rating-badge.tsx`
- `src/components/stats/stats-rating-distribution.tsx`

Universal green-good/red-bad convention is preserved inside score displays and does not leak into app chrome, CTAs, or navigation. Rating teal coincidentally aligns with `--live` (semantically compatible: "high score" and "available" are both positive signals).

## Migration rules

- `--accent-red` → alias to `--brand` (maintain var name during transition, delete in Phase 10)
- `--accent-teal` → alias to `--live`
- `bg-purple-*`, `text-purple-*`, `border-purple-*` in code → `bg-brand`, `text-brand-ink`, `border-brand` where semantically correct; `ink-faint` otherwise
- `bg-yellow-*`, `text-yellow-*` → ink-grey ramp
- `bg-red-*`, `text-red-*` when used for CTAs/wordmark → `--brand`; when used for destructive/error → keep as `--accent-red` via `--destructive` alias

## Consequences

**Wins:**
- Six colors → two colors with strict semantic rules
- "Is this good?" (rating) and "Is this available?" (live) become the only chromatic signals
- Brand becomes memorable through repetition, not dilution
- Retiring gold/purple cuts ~17 hard-coded class occurrences across ~5 files

**Costs:**
- Arc tracker canon loses its purple identity (migrates to brand ember)
- Stats subsection eyebrows lose per-section color coding (become monochrome mono labels)
- Future "I want a new accent for X" requests must justify against this rule or be refused

## Preflight audit trail

`ui-ux-designer` skill per `CLAUDE.md` auto-invokes before UI changes. This rehaul's "designer output" is the pre-existing `docs/redesign/Design Critique.html` + prototype at `C:\Workspace\agents\dev-agent\.tmp\cinevault\` — produced by a design critic before this work started. ADR documents the adopted decisions; no further pre-UI audit needed unless a new page deviates from these rules.

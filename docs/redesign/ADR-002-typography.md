# ADR-002: Typography — editorial serif + humanist sans + utilitarian mono

**Status:** Accepted (2026-04-18)
**Context:** Cinematic rehaul (branch `redesign/cinematic-rehaul`)

## Context

Pre-rehaul stack: Space Grotesk (headings) + IBM Plex Sans (body). Both are fine humanist sans-serifs but neither delivers the editorial/cinematic voice the critique calls for. The most-praised type treatment in the current app — the display-serif overprint on poster art ("PROJECT / HAIL MARY", "FIGHT CLUB") — is not actually part of the current type system; it's per-component ad-hoc.

## Decision

**Three-family system, wired via `next/font/google`:**

| Role | Family | CSS Var | Weights | Use |
|------|--------|---------|---------|-----|
| Display / editorial | **Fraunces** (variable, opsz 9..144) | `--serif` | 400, 500, italic 400, italic 500 | Hero headlines, page titles, italic emphasis, wordmark |
| Body / UI | **Inter** | `--sans` | 400, 500, 600 | Paragraph text, buttons, card content, form labels |
| Utility | **JetBrains Mono** | `--mono` | 400, 500 | Eyebrows, page numbers, metadata, timestamps, "REEL 01" labels |

## Hierarchy rules

**Fraunces (serif):**
- Hero numbers: 72-140px, weight 500, letter-spacing -0.02em, line-height 0.85-1
- Page titles: 44-72px, weight 500, letter-spacing -0.02em
- Section titles: 32-44px, weight 500
- Italic variant `<em class="serif-i">`: used for:
  - Emphasis in editorial copy
  - Wordmark (`Cine*Vault*`)
  - Brand-tinted accent words (colored `--brand`)

**Inter (sans):**
- Body: 15-17px, weight 400, line-height 1.55
- UI chrome: 13-14px, weight 500
- Buttons: 13px, weight 500, letter-spacing 0.02em

**JetBrains Mono (mono):**
- Eyebrows: 11-12px, letter-spacing 0.14-0.20em, `text-transform: uppercase`, `color: --ink-dim`
- Page numbers / counts: 10-11px, letter-spacing 0.16em, `color: --ink-faint`
- Timestamps / metadata: 9-11px, letter-spacing 0.2-0.3em, uppercase

**Do not mix:** no third-party fonts, no in-component font-family overrides, no web-safe fallbacks beyond the `next/font` auto-fallback stack.

## Retired

- Space Grotesk → removed from `layout.tsx` imports and CSS vars
- IBM Plex Sans → removed

## Wiring

`src/app/layout.tsx` imports:

```tsx
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
  style: ["normal", "italic"],
  weight: ["400", "500"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});
```

Root layout applies `${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable}` to `<html>`. Tailwind v4 `@theme inline` maps `--font-serif: var(--font-fraunces)`, `--font-sans: var(--font-inter)`, `--font-mono: var(--font-mono)`.

## Consequences

**Wins:**
- Editorial voice without per-component font hacks
- Fraunces's optical-size axis means it renders correctly at any size
- Inter is the best humanist sans for UI and has proven cross-browser rendering
- JetBrains Mono gives the "developer tool / film metadata" flavor the prototype wants

**Costs:**
- Bundle size: ~3 font families with variable axes adds weight. Mitigation: subset to `latin` only, use `display: "swap"` (already standard), rely on `next/font` automatic preloading
- Existing component text ratios may need tuning when Fraunces replaces Space Grotesk in H1/H2 (Fraunces runs narrower at same px)

## Verification

After Phase 1 lands:
- `npm run build` — bundle budget check (flag if +>100KB for fonts)
- Visual smoke: every heading in every route renders Fraunces, no FOUC longer than 200ms
- Console network tab: 3 font requests (Fraunces variable woff2, Inter variable woff2, JBM variable woff2)

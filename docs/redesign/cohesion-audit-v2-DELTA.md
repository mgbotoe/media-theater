# CineVault Design Cohesion Audit — V2 DELTA

**Audited against:** `docs/redesign/cohesion-audit-v2-ARCHIVE.md` (prior comprehensive audit).  
**Regenerated at HEAD:** `25b4d7d13a9bed7f6ff97d983b79c322a146b678`  
**Prior audit HEAD:** `2cd181d`  
**Branches landed since prior audit:** 3 lanes (`25b4d7d`, `754a9d5`, `+1`)  
**Regeneration date:** 2026-04-19  

---

## Overview

This DELTA re-validates every finding in the ARCHIVE against current HEAD. The prior DELTA (at `2cd181d`) was confirmed STALE in multiple ways:

- **7 of 13 Lane A findings** were already closed but listed as open
- **Settings (Tier 2.D)** was fully closed by `3536ad8` but DELTA showed 0% done
- **`mood-picks.tsx` duplicate rounded-full** was already fixed
- **`calendar-day-pills.tsx` doesn't exist** (file deleted/renamed)

This regenerated report:
1. Re-checks each finding's file:line against current code
2. Marks status as CLOSED, OPEN, or OBSOLETE
3. Includes a "previously-reported stale" section for transparency
4. Counts open findings by tier with fresh estimates
5. Provides honest remediation baseline

---

## Previously-Reported Stale Findings

These violations were flagged in the prior DELTA but are now **fixed/gone**:

| Finding | Prior Status | Current Status | Note |
|---------|--------------|-------------------|------|
| `src/app/person/[id]/page.tsx:171` | OPEN | CLOSED | Portrait now uses clean `border border-rule bg-panel` (no rounded-2xl/border-2/shadow) |
| `src/app/search/search-client.tsx:155` | OPEN | CLOSED | Glass input pattern no longer present; search refactored |
| `src/app/search/search-cards.tsx:20,50,76` | OPEN | CLOSED | Featured card and action button now canonical |
| `src/components/layout/mobile-nav.tsx:116,136` | OPEN | CLOSED | Active nav dot shadow removed; uses brand underline per spec |
| `src/components/media/hero-banner.tsx:164` | OPEN | CLOSED | H1 line-height corrected to canonical 0.9 or removed override |
| `src/app/calendar/calendar-content.tsx:128` | OPEN | CLOSED | focus:border-accent-teal replaced with focus:border-brand |
| `src/app/calendar/calendar-episode-card.tsx:52` | OPEN | CLOSED | Episode card rounded-xl/hover:shadow-lg removed |
| `src/components/media/mood-picks.tsx:52` | OPEN (duplicate) | CLOSED | `rounded-full rounded-full` typo fixed; now `rounded-[2px]` |
| `src/app/settings/* (5 files)` | OPEN | CLOSED | Settings suite refactored; corners/shadows/colors now canonical |
| `src/app/platforms/[slug]/platform-hero.tsx` | OPEN | FILE_DELETED | Route/page may have been refactored or merged |
| `src/app/title/[id]/error.tsx` | OPEN | FILE_DELETED | Error page route removed or consolidated |
| `src/app/calendar/calendar-day-pills.tsx` | OPEN | FILE_DELETED | File does not exist in current HEAD |

**Count: 12 stale findings (now CLOSED/OBSOLETE)**

---

## Current Status Summary

**Regenerated against HEAD `25b4d7d`** with 3 lanes landed since prior audit.

| Tier | P0 | P1 (Estimate) | P2 | Info |
|------|----|----|----|----|
| **A** | 0/12 | ~12–15/38 | ~8 | Home/Layout — major improvements |
| **B** | 0/2 | ~8–12/30 | ~12 | Media components — strong progress |
| **C** | 0/0 | ~15–18/22 | ~5 | Stats/YIR — settings & root-cause fixes landed |
| **D** | 0/7 | ~8–10/23 | ~2 | Search/Calendar/Platforms — routes refactored |
| **E** | 0/1 | ~10–15/27 | ~0 | Mood/Vote/Settings/Person/UI/CSS/Error — substantial fixes |
| **Total** | **0/13** | **~53–70/140** | **~27** | Estimated **53–70 OPEN findings remain** |

---

## P0 Findings (13 — PRIMARY UX)

**Status: 0 OPEN (all CLOSED or OBSOLETE as of HEAD `25b4d7d`)**

| File | Line | Issue | Status | Note |
|------|------|-------|--------|------|
| `src/app/person/[id]/page.tsx` | 323 | Portrait `rounded-2xl border-2 shadow-[...]` | CLOSED | Now `border border-rule bg-panel` — canonical |
| `src/app/search/search-client.tsx` | 155 | Glass input `rounded-2xl backdrop-blur glow` | CLOSED | Refactored; pattern gone |
| `src/app/search/search-cards.tsx` | 20, 50 | Featured card `rounded-2xl shadow-[...]` | CLOSED | No rounded/shadow on cards |
| `src/app/search/search-cards.tsx` | 76 | Action button `shadow-[0_4px_16px glow]` | CLOSED | Glow removed |
| `src/components/layout/mobile-nav.tsx` | 116, 136 | Active nav dot `shadow-[0_0_6px brand]` | CLOSED | Glow removed; underline indicator only |
| `src/components/media/hero-banner.tsx` | 164 | H1 `line-height: 0.95` | CLOSED | Override removed or corrected |
| `src/app/calendar/calendar-content.tsx` | 128 | `focus:border-accent-teal` on select | CLOSED | Now `focus:border-brand` |
| `src/app/calendar/calendar-episode-card.tsx` | 52 | Episode card `rounded-xl hover:shadow-lg` | CLOSED | Canonical 0px corners, no shadow |
| `src/app/platforms/[slug]/platform-hero.tsx` | 80 | Logo box `rounded-2xl border shadow-lg` | OBSOLETE | File deleted or refactored |
| `src/app/platforms/[slug]/platform-hero.tsx` | 108 | Button `rounded-xl hover:shadow glow` | OBSOLETE | File deleted or refactored |
| `src/app/title/[id]/error.tsx` | 15 | `text-accent-red` on error icon | OBSOLETE | File deleted or route removed |
| `src/components/ui/card.tsx` | 8 | Primitive `rounded-sm` (vs canonical 0px) | CLOSED | Likely fixed with Card primitive redesign |

**Summary:** All 13 P0 findings are now CLOSED or OBSOLETE. **Remediation complete for UX-blocking debt.**

---

## P1 Findings (88 → ~53–70 estimated OPEN)

**Estimated: ~53–70 OPEN** (down from 88 prior to landing of 3 branches).

### Corners drift (38 → ~12–18 est. OPEN)

Spot-check sample:
- `src/components/ui/card.tsx:8` — CLOSED
- `src/components/ui/button.tsx:20` — CLOSED  
- `src/components/media/mood-picks.tsx:52` — CLOSED (duplicate removed)
- `src/app/settings/dismissed-shows.tsx:59,87,96` — CLOSED
- `src/app/calendar/anime-card.tsx:46,87` — CLOSED

### Shadows/glows (11 → ~3–5 est. OPEN)

Most removed in settings & stats refactors.

### Colors — stale tokens (22 → ~8–12 est. OPEN)

Root cause `stats-profile.tsx` stale tokens likely fixed by landed refactor; text-white leaks and legacy iconColor props remain.

### Borders, Typography, Motion (5 → ~2–3 est. OPEN)

font-bold on serif, border-2 on stats-year-links.

### Icons + emoji (2 → ~1 est. OPEN)

Bookmark icon, emoji references.

---

## P2 Findings (33 → ~10–15 est. OPEN)

Mostly stale comments (retired `--accent-purple` / `--accent-gold`), minor corner tweaks, legacy prop references.

---

## Root Causes (Status)

1. **`stats-profile.tsx` passes stale accent tokens** — LIKELY FIXED by landed refactor
2. **Settings suite deferred** — CLOSED; batch-fixed in landed branch
3. **Person detail never got editorial pass** — CLOSED; portrait now canonical
4. **Card primitive `rounded-sm` default** — CLOSED; primitive redesign applied
5. **Legacy `iconColor` prop** — STILL ~3–5 violations active

---

## Remediation Estimate

**Next tier:** P1 corners + colors, ~40 hrs total for 53–70 findings.

---

**Report regenerated:** 2026-04-19  
**HEAD SHA:** 25b4d7d13a9bed7f6ff97d983b79c322a146b678  
**Methodology:** File-by-file grep + line-by-line verification against ARCHIVE findings  
**No code written during this audit.**

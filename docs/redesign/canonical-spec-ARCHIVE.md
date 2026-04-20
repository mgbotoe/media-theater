# CineVault Canonical Design Spec

**Source:** handoff bundle at `C:\Workspace\agents\dev-agent\.tmp\cinevault-handoff\design-a-website-for-someone-in-the-ai-industry\project\` — extracted 2026-04-19 by reading all CSS + JSX files end-to-end.

This is the single source of truth the audit checks against. When code drifts, this wins.

---

## 1. Tokens

### Ink ramp (warm-neutral)
| Token | Value | Purpose |
|-------|-------|---------|
| `--bg` | `#0b0b0d` | Page background (deep noir) |
| `--bg-2` | `#0f0f12` | Secondary bg |
| `--panel` | `#141418` | Card/panel bg |
| `--panel-2` | `#1a1a20` | Panel hover state |
| `--ink` | `#edeae4` | Primary text (warm white) |
| `--ink-2` | `#cfcbc3` | Secondary text |
| `--ink-dim` | `#8e8a82` | Tertiary/label text |
| `--ink-faint` | `#5a5852` | Meta/number text |
| `--ink-whisper` | `#38363230` | Nearly invisible (placeholders) |
| `--rule` | `#26262c` | Borders, dividers |
| `--rule-2` | `#1d1d22` | Subtle inner borders |

### Brand ember
| Token | Value | Use |
|-------|-------|-----|
| `--brand` | `oklch(0.62 0.17 30)` | CTA buttons, wordmark em, active underlines, section marks, progress bars |
| `--brand-ink` | `oklch(0.78 0.12 35)` | Softened brand for text (eyebrow nums, score numbers, italic emphasis) |
| `--brand-dim` | `oklch(0.42 0.1 30)` | Darkened brand for hover/inactive |

### Live signal
| Token | Value | Use |
|-------|-------|-----|
| `--live` | `oklch(0.78 0.1 190)` | ONLY streamable indicators, pulsing dots, live badges — never leaked |

### Type families
| Token | Value |
|-------|-------|
| `--serif` | `Fraunces, Canela, Georgia, serif` |
| `--sans` | `Inter, system-ui, sans-serif` |
| `--mono` | `JetBrains Mono, ui-monospace, monospace` |

---

## 2. Typography ramp

### Display
- Hero title (homepage): `clamp(64px, 8vw, 112px)` · LH `0.9` · LS `-0.035em` · serif 500
- Title-detail hero: `clamp(56px, 9vw, 120px)` · LH `0.88` · LS `-0.035em` · serif 500
- Stats big number: `clamp(120px, 18vw, 240px)` · LH `0.85` · LS `-0.04em` · serif 500
- YIR year: `clamp(180px, 24vw, 360px)` · LH `0.85` · LS `-0.04em`
- YIR huge stat: `clamp(140px, 18vw, 260px)` · LH `0.9` · LS `-0.04em`
- Person name: `clamp(80px, 10vw, 140px)` · LH `0.9` · LS `-0.03em` · serif 500
- YIR director name: `clamp(80px, 10vw, 140px)` · LH `0.9` · LS `-0.03em`

### Section head
- h2: `44px` · LH `1` · LS `-0.02em` · serif 500
- Num (big serif index): `72px` · LH `0.85` · LS `-0.03em` · serif 500 · color `--ink-faint`

### Body
- Default: `15px` · LH `1.55` · Inter
- Search/tagline italic: `22px` · LH `1.4` · serif italic
- Synopsis: `24px` · serif italic
- Person bio: `20px` · LH `1.55` · serif italic
- Cast role: `13px` · serif italic
- Poster title: `15px` · LH `1.2` · sans

### Eyebrow / mono labels
- Eyebrow: `11px` · tracking `0.2em` · uppercase · mono · `--ink-dim`
  - `.num` span: `--brand-ink`
  - `.mark` span: `--brand` (a ● character)
- Mono (generic): `11px` · tracking `0.14em` · uppercase · mono
- Small mono (subscripts, poster sub): `10px` · tracking `0.12em`
- Footer h4: `10px` · tracking `0.2em` · uppercase · mono · `--ink-faint`
- Genre badge: `10px` · tracking `0.14em` · uppercase · mono
- Search rank: `10px` · tracking `0.15em` · mono

### Card/poster
- Poster title: `15px` · LH `1.2`
- Search hit title: `28px` · 500
- Director name (stats): `26px` · serif 500
- Director row: `11px` mono (index) | `26px` serif (name) | `11px` mono (sig) | `28px` serif (count)
- Genre slice pct: `44px` · serif 500
- Genre slice label: `10px` · mono

---

## 3. Spacing ramp (observed px)

Most-used values in declining frequency:
| Value | Context |
|-------|---------|
| `48px` | Container horizontal padding, section gaps, nav padding |
| `80px` | Section vertical spacing, grid gaps, hero padding |
| `60px` | Footer margin-top, secondary section spacing |
| `40px` | Card/row padding, moderate section gaps |
| `32px` | Mid-level spacing, stat blocks |
| `28px` | Hero margins |
| `24px` | Card interior, moderate gaps |
| `20px` | Small card padding, label spacing |
| `14px` | Row interior, grid gaps (tight) |
| `12px` | Button padding, tight gaps |
| `10px` | Minimal padding |

---

## 4. Corners / border-radius

| Value | Frequency | Elements |
|-------|-----------|----------|
| `0px` | **Default — most elements** | Cards, sections, panels, containers, poster art, hero cards, rows |
| `2px` | Interactive elements | Buttons, genre badges, video player controls, filter pills |
| `50%` | Portraits / avatars | Cast headshots, person detail photo, search jump avatars |
| `6px` | Rare | Only in frosted-blur / backdrop-filter contexts |

**Design principle:** near-zero radius drives noir editorial severity. **NOT** `rounded-sm` (which is `4px` in Tailwind) — canonical is **zero**. Only circles (50%) for portraits and minimal 2px for interactive elements.

---

## 5. Shadows

**Philosophy:** NO drop shadows on editorial cards. No glow on brand. All shadows are structural vignettes and inset effects.

| Shadow | Where |
|--------|-------|
| `0 20px 40px -10px rgba(0,0,0,0.6), 0 0 0 1px var(--brand)` | Poster hover — brand ring + dark drop |
| `inset 0 0 220px 40px rgba(0,0,0,0.85)` | Hero vignette (`.hero-vignette`) |
| `0 0 10px var(--live)` | Live dot glow (`.now-dot`), live availability indicator |
| `0 0 6px var(--live)` | Small availability dot glow |
| `0 30px 60px rgba(0,0,0,0.6)` | YIR mosaic poster floating effect |
| `0 0 10px var(--brand)` | DNA bar fill glow (stats page) |

**No shadows on:** base cards, buttons, panels, rows, headers, inputs. Only accent glows on brand and live elements.

---

## 6. Color usage rules

### `--brand` (ember) appears on:
- CTA `.btn-primary` background
- Wordmark em: `Cine<em>Vault</em>`
- Nav link active underline
- Eyebrow `.mark` character (●)
- Section head rule underline (`.td-underline`)
- Director bars fill (stats, person page)
- DNA bars (stats)
- Genre slice backgrounds as tints: `color-mix(in oklch, var(--brand) 30%, var(--bg))`
- YIR decade bars gradient
- Border highlights on hover (e.g. `.plat-card:hover`)

### `--brand-ink` (softened) appears on:
- Eyebrow numbers `.eyebrow .num`
- Stat values (`.hero-stat-val.brand`)
- Score numbers in poster sub (`.poster-sub`)
- Director count (stats)
- Genre slice pct (stats)
- Search hit number (large)
- Person bio (secondary emphasis)
- Watchlist / Library stat numbers
- YIR subyear, genre rows

### `--live` (teal) appears on — and NOWHERE ELSE:
- Pulsing dot indicator (`.now-dot`)
- "Streaming" stat label color
- Live availability badges (`.td-avail-row .dot`)
- YIR pip fill (progress bar)
- YIR navigation on hover

**No leak outside availability/live context.**

### Rating colors (`--rating-great/good/meh/bad`)
Not defined as CSS vars in canonical CSS — the handoff uses `--brand-ink` for score numbers (44px). Production app keeps them as a scoped exception only in `score-ring.tsx`, `rating-badge.tsx`, `stats-rating-distribution.tsx`.

---

## 7. Component patterns

### Nav (`.nav`)
- Sticky top, z-index 40
- Grid `auto 1fr auto` (logo, center links, right actions)
- `backdrop-filter: blur(14px)`
- Padding `18px 48px`
- Border-bottom `1px solid var(--rule)`

**Logo (`.logo`):** serif `22px` weight 500, LS `-0.01em`; `<em>` italic `--brand`; sub: mono `9px`, LS `0.3em`, `--ink-faint`.
**Nav link (`.nav-link`):** mono `11px`, LS `0.18em`, uppercase; active underline `1px solid var(--brand)` at `bottom: -4px`.
**Now chip (`.now-chip`):** border `1px solid var(--rule)`, radius `100px`; `.now-dot` 6px circle, `background: var(--live)`, glow shadow.

### Footer (`.footer`)
- `grid-template-columns: 1fr 1fr 1fr`
- Padding `60px 48px 80px`, gap `60px`
- Color `--ink-dim`, size `13px`

### Section head (`.section-head`)
Grid `auto 1fr auto auto` (num, title/eyebrow, count, see-all). Eyebrow + h2 (serif `44px`). Count: mono `11px`, `--ink-faint`. See-all: mono `11px`, `--ink-dim`, hover `--brand-ink`. Border-bottom `1px solid var(--rule)`.

### Poster (`.poster`)
- Aspect `2/3`
- `.poster-art`: border `1px solid var(--rule)`; hover: border `var(--brand)` + poster-hover shadow
- `.poster-meta`: padding `12px 2px`
- `.poster-title`: `15px`, line-clamp 1
- `.poster-sub`: flex, `10px`; year + score (score in `--brand-ink`)
- Watched badge: `9px` mono, top-right position, bg `rgba(11,11,13,0.85)`, color `var(--live)`

### Buttons
- `.btn` base: border `1px solid var(--rule)`, padding `12px 22px`, radius `2px`, no background
- `.btn-primary`: `background: var(--brand)`, `color: #0b0b0d`, hover darker oklch
- `.btn-ghost`: transparent, border-color transparent, `color: var(--ink-dim)`, hover `color: var(--ink)` + rule border

### Badge / pill (inline)
- Mono label: `10px`, LS `0.2em`, uppercase
- Genre: padding `5px 10px`, border `1px solid var(--rule)`, radius `2px`, `--ink-dim`

### Hero patterns

**Homepage hero (`.hero`):** backdrop with radial + linear gradient overlays; vignette inset shadow; grid `1.1fr 1fr`; title italic em `--brand-ink`; synopsis serif-italic `22px`; stats row border-top; side label vertical-rl rotated `--ink-faint`.

**Title detail hero (`.td-hero`):** backdrop + brand-tinted radial overlay; grid `1fr auto` (left content, right score ring); underline `2px solid var(--brand)` 120px wide; genres flex gap `6px`; score ring SVG circle, stroke `var(--brand)`, text `44px` serif, label `7px` mono.

**Stats hero (`.stats-hero`):** mosaic grid of watched titles, rotated, saturate/brightness filtered; big number + unit combo; 3-col side panels: num `48px` serif, label `10px` mono.

### Filter / tab strip
- `.search-filter`: border `1px solid var(--rule)`, padding `8px 14px`, `10px` mono
- Active: `background: var(--brand)`, `border-color: var(--brand)`, `color: white`

### Input (search)
- `.search-input`: transparent, `64px` serif weight 500, placeholder italic `--ink-whisper`
- Clear button: border `1px solid var(--rule)`, `10px` mono, hover `--brand` + brand border

### Portrait card (cast, person detail)
- `.td-cast-row`: grid 2 rows, aspect 1 circle img, name `17px`, role `13px` italic; hover grayscale → color
- `.person-portrait`: aspect `3/4`, border `1px solid var(--rule)`, label overlay bottom-left

### Ledger stat block (person, stats)
Pattern: `<label small mono> / <value large serif> / <sub small mono>`:
- Label: `9px`, `--ink-faint`, LS `0.25em`
- Value: `48px` serif 500, LH `1`
- Sub: `9px` mono, `--ink-dim`, LS `0.2em`

### Grid/list toggle (library)
- `.lib-ctrl-group`: flex, border `1px solid var(--rule)`, buttons have right border except last
- Active: `background: var(--brand)`, `color: white`

---

## 8. Motion / animation

| Keyframe | Duration | Purpose |
|----------|----------|---------|
| `fadeIn` | `0.5s` | Entry — opacity 0→1, translateY 8px→0, cubic-bezier(0.2, 0.8, 0.2, 1) |
| `pulse` | `2s` | Continuous — opacity 1→0.4→1, ease-in-out |
| `mosaicIn` | `1.2s` | Staggered tile entry — opacity 0→1, scale 1.08→1 |
| `mosFloat` | `2s` | YIR poster float — opacity 0→0.35, translateY 30px→0 |
| `barIn` | `1s` | Stats decade bars — height 0→full, cubic-bezier(0.2, 0.8, 0.2, 1) |
| `dnaIn` | `1.5s` | DNA bar fill — width 0→full |
| `pipfill` | `6s` | YIR pip progress — width 0→100%, linear |
| `yirIn` | `0.6s` | YIR slide — opacity 0→1, translateX 40px→0 |

### Transitions (not keyframes)
- Button hover: `all 0.2s`
- Poster hover: `transform 0.3s` (translateY -4px)
- Nav link: `color 0.15s`
- Director row hover: `background 0.2s`

---

## 9. Responsive

**Single breakpoint:** `@media (max-width: 860px)` (the handoff uses no other).

| Element | Desktop | Mobile |
|---------|---------|--------|
| Nav | flex 3 cols | 2 cols (logo + right) |
| Nav links | visible | `display: none` |
| Container | `0 48px` | `0 20px` |
| Hero | `88vh` clamp | auto, min 600px |
| Hero grid | `1.1fr 1fr` | `1fr` |
| Hero title | clamp 64-112px | `56px` |
| Mood grid | 4 cols | 2 cols |
| Platforms grid | 4 cols | 2 cols |
| Search people | 2 cols | 1 col |
| Watchlist/Library title | `80px` | `48px` |
| Title detail | `1fr 280px` | `1fr` |
| Person layout | `320px 1fr` | `1fr` |
| Person portrait | full | max `240px` |
| Person ledger | 4 col | 2 col |
| YIR director slide | `1fr 1fr` | `1fr` |
| YIR top row | 6 cols | 4 cols |
| Mobile bar | `display: none` | `display: grid` 5 cols |
| Body padding bottom | `0` | `64px` (mobile bar space) |
| Footer | 3 col | 1 col |

---

## 10. Cross-file conventions

### Eyebrow format
```
<div class="eyebrow">
  <span class="num">/NN/</span> LABEL
  [optional <span class="mark">●</span>]
</div>
```
- Indexed as `/01/ LABEL` or `/NN/ / LABEL`
- Numbered span always `--brand-ink`
- Mark always `--brand`

### Section head format
```tsx
<SectionHead
  num={2}
  eyebrow="The Brief"
  title="What it's"
  titleItalic="about"
  count={titles.length}
  onSeeAll={handler}
/>
```
Renders: number (72px) | eyebrow + h2 | count mono | see-all button.

### Borders
- Primary rule: `border-bottom: 1px solid var(--rule)`
- Subtle inner: `border-bottom: 1px solid var(--rule-2)`
- Left accent: `border-left: 2px solid var(--brand)` (watchlist rows, person collabs)
- Card: `border: 1px solid var(--rule)`, hover → `var(--brand)`

### Corner convention
**Default is 0px.** Specific usage only:
- Buttons/badges/filters: `2px`
- Portraits/avatars: `50%`
- Frosted-blur rare cases: `6px`

### Mobile-bar bottom spacing
Routes must reserve `64px` bottom padding on mobile for the 5-tab bar.

---

---

## 11. Watched for discovery

### Rules (Dina-confirmed, 2026-04-19)

| Media type | Hide condition | Rationale |
|------------|---------------|-----------|
| **Movie** | Any diary entry exists for that `titleId` | Rewatch discovery not desired — once logged, it's done |
| **TV show** | `completedShowIds` (from `useTraktProgressContext`) contains the `id` | Diary entries alone are insufficient; a single entry often represents a partial watch. Trakt auto-un-completes shows when new episodes drop, so currently-airing shows re-enter discovery automatically |

### Implementation

- Pure predicate: `shouldHideForDiscovery(item: MediaCard, ctx: WatchedContext): boolean` in `src/lib/watched-filter.ts`
- Context builder: `buildWatchedContext(entries, completedShowIds)` — separates movie diary from TV completion; call once per render/request
- **TV diary entries (`watchedTvIds`) must NOT be used as a hide signal** — the `!watchedTvIds.has()` clause was a bug (removed in this branch)

### Per-surface filter policy

| Surface | Filter applied | Notes |
|---------|---------------|-------|
| Homepage rows (`WatchedCardRow`) | `shouldHideForDiscovery` | Gated on `diaryLoaded && progressLoaded` — shows all until both load |
| Mood recommendations | `shouldHideForDiscovery` | Applied after AI response arrives |
| Roulette pick validation | `shouldHideForDiscovery` | Re-rolls once if pick is hidden; falls back to showing it on second attempt |
| Platform hero (`platform-hero.tsx`) | Flat `watchedIds` (out of scope — not fixed here) | Known deviation; future cleanup |
| Community picks (`community-picks.tsx`) | Flat `watchedIds` (out of scope) | Known deviation; future cleanup |
| Hero banner (`hero-banner.tsx`) | Flat `watchedIds` (out of scope) | Known deviation; future cleanup |

_End canonical spec. When code conflicts with this doc, this doc wins._

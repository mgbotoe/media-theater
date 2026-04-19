# CineVault Canonical Component Patterns

Extracted from the CineVault prototype. Use as the template for rebuilding Watchlist, then conform Home/Library/Person/Calendar/Mood/Stats to match.

---

## 1. Page Head Pattern

**Used in:** Home, Watchlist, Library, Person, TitleDetail, Search, Mood, Calendar, Platforms

**Pattern:** Numbered eyebrow + large serif H1 w/ italic brand accent + mono metadata + optional right-side stats block.

**CSS Classes:**
```
.eyebrow { font-family: var(--mono); font-size: 11px; letter-spacing: 0.2em; color: var(--ink-dim); }
.eyebrow .num { color: var(--brand-ink); }
.eyebrow .mark { color: var(--brand); }
```

---

## 2. Title Card — Grid (Poster-first)

**Used in:** Home rows, Library grid, Discover rows

**CSS Classes:**
```
.lib-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.lib-card { cursor: pointer; animation: fadeIn 0.5s backwards; }
.lib-card-art { aspect-ratio: 2/3; background-size: cover; transition: transform 0.3s; }
.lib-card:hover .lib-card-art { transform: translateY(-4px); }
.lib-card-rating { position: absolute; bottom: 0; left: 0; right: 0; color: var(--brand-ink); }
```

**Pattern:** 6-column grid, 2:3 poster, rating overlay bottom-right, title + meta. Hover: lift 4px.

---

## 3. Title Card — Row

**Used in:** Watchlist tier lists, Library list view, Person filmography

**CSS Classes:**
```
.wl-row {
  display: grid; grid-template-columns: 72px 1fr auto auto auto;
  gap: 24px; align-items: center;
  padding: 16px 20px; background: var(--panel); border-left: 2px solid var(--rule);
  transition: all 0.2s;
}
.wl-row:hover { 
  background: var(--panel-2); 
  border-left-color: var(--brand); 
  padding-left: 30px; 
}
.wl-row-poster { width: 72px; height: 108px; }
.wl-row-title { font-size: 24px; font-weight: 500; }
```

**Pattern:** Small poster (72x108) + body (title, meta, reason) + right KPIs (age, score) + CTA. Hover: bg lighten, left border brand, indent 10px.

---

## 4. Hero / Spotlight Card — two DETAIL subtypes

**Subtype A — Identity (overlay)**: used for Person. Portrait + info overlaid on backdrop. Canonical per prototype.

**Subtype B — Artifact (backdrop + masthead)**: used for Title. Backdrop-only hero (no info overlay); below hero is a poster column + info column. The poster IS the primary identifying asset, which the identity subtype doesn't need. Diverges from the prototype's strict pattern but is the right fit for title pages.

**CSS Classes (both):**
```
.hero { position: relative; height: clamp(620px, 88vh, 880px); }  /* identity */
.hero { aspect-ratio: 21/8; max-height: 420px; }                   /* artifact */
.hero-bg { position: absolute; inset: 0; filter: saturate(0.7) contrast(1.05); }
.hero-grade { position: absolute; inset: 0; background: radial-gradient(...); }
.hero-title { font-size: clamp(64px, 8vw, 112px); font-weight: 500; }
```

**Layout for Artifact subtype:**
- Hero: 420px max backdrop + gradient + ember radial glow
- Below hero (pulled up `-mt-16`): grid `[220px_1fr]` poster | info
- Info column holds: narrative beats (FILE eyebrow, logo, tagline, meta, director, genres, CineVault score + pills, overview, collection pointer) → utility rows (KPI ledger 4-col, actions 4-col, where-to-stream strip, external links strip)

**Rejected: right-rail variant.** Tried `[220_1fr_300]` 3-col grid to move utility (actions, ledger, stream, external) into a dedicated rail. Failed because rail at 300px cramps buttons (wrap to 2-3 rows), squeezes KPI cells, and narrows the info column further. Intentional narrow-to-wide rhythm within a 2-col layout works better.

---

## 5. Section Head

**Used in:** Between rows on Home, TitleDetail, Person pages

**CSS Classes:**
```
.section-head {
  display: grid; grid-template-columns: auto 1fr auto auto;
  gap: 24px; align-items: baseline;
  padding: 0 0 24px;
  border-bottom: 1px solid var(--rule);
}
.section-head .num {
  font-family: var(--serif);
  font-size: 72px;
  color: var(--ink-faint);
  font-weight: 500;
}
.section-head h2 {
  font-family: var(--serif);
  font-size: 44px;
  font-weight: 500;
}
.section-head h2 em { font-style: italic; color: var(--brand-ink); }
```

**Pattern:** Large faint number (72px serif) + h2 w/ italic brand accent + count label (mono, right).

---

## 6. KPI / Stat Block

**Vertical (Hero):** mono label (10px, faint) + serif number (28px)
**Horizontal (Ledger):** mono label (9px, faint) + serif number (36px)

```
.hero-stat-label { font-family: var(--mono); font-size: 10px; color: var(--ink-faint); }
.hero-stat-val { font-family: var(--serif); font-size: 28px; font-weight: 500; }
.wl-stat-l { font-size: 9px; color: var(--ink-faint); }
.wl-stat-n { font-size: 36px; font-weight: 500; }
```

**Pattern:** Mono label (9–10px, faint) + large serif number (20–72px), vertical or horizontal stack.

---

## 7. Buttons

**Canonical variants** (`src/components/ui/button.tsx`):

| Variant | Visual | When to use |
|---------|--------|-------------|
| `primary` | bg-brand, border-brand, text-background | Strongest CTA — one per section max |
| `ghost` | transparent, text-ink-dim, hover:border-rule | Low-hierarchy utility actions |
| `live` | border-live/40, bg-live/10, text-live, hover:border-live | Actions on actively-available content (Sync, Refresh) — uses --live teal token |
| `danger-ghost` | transparent, text-ink-dim, hover:border-accent-red/40 hover:text-accent-red | Destructive actions (Disconnect, Logout) |

**Non-canonical (back-compat only, migrate when touching callers):**
- `secondary`, `outline` — consolidate into `ghost`
- `purple` — zero call sites, remove when confirmed safe

**CSS Classes:**
```
.btn {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 12px 22px; border-radius: 2px;
  font-size: 13px; font-weight: 500;
  background: transparent; border: 1px solid var(--rule);
  transition: all 0.2s;
}
.btn-primary      { background: var(--brand); border-color: var(--brand); color: #0b0b0d; }
.btn-ghost        { border-color: transparent; color: var(--ink-dim); }
.btn-ghost:hover  { color: var(--ink); border-color: var(--rule); }
.btn-live         { border-color: color-mix(in oklch, var(--live) 40%, transparent); background: color-mix(in oklch, var(--live) 10%, transparent); color: var(--live); }
.btn-live:hover   { border-color: var(--live); background: color-mix(in oklch, var(--live) 20%, transparent); }
.btn-danger-ghost:hover { border-color: color-mix(in oklch, var(--accent-red) 40%, transparent); color: var(--accent-red); }
```

**Pattern:** Sans text, icon optional (left). All: 2px radius, 0.2s transition. Sizes: sm (h-8 px-3 12px), md (h-10 px-5 13px), lg (h-12 px-7 14px).

---

## 8. Filter Pills

**CSS Classes:**
```
.lib-ctrl-group { display: flex; gap: 0; border: 1px solid var(--rule); }
.lib-ctrl {
  background: transparent; border: none; color: var(--ink-dim);
  padding: 8px 12px; font-size: 10px; border-right: 1px solid var(--rule);
}
.lib-ctrl.active { background: var(--brand); color: white; }
```

**Pattern:** Butted pill group, dividing borders. Inactive: transparent, mono. Active: brand bg + white text.

---

## 9. Hover States

No drop shadows or glows. Only: border color, background shade, Y-translate, scale.

```
.poster:hover { transform: translateY(-4px); }
.poster:hover .poster-art { border-color: var(--brand); }
.wl-row:hover { background: var(--panel-2); border-left-color: var(--brand); padding-left: 30px; }
.plat-card:hover { border-color: var(--brand); transform: translateY(-4px); }
.plat-card:hover .plat-bg { transform: scale(1.08); filter: brightness(0.55); }
```

---

## 10. Empty State

**CSS Classes:**
```
.search-nohits { padding: 80px 0; text-align: center; border-top: 1px dashed var(--rule); }
```

**Pattern:** Dashed top border + large italic serif copy + mono hint text (muted).

---

## CSS Token Reference

```
:root {
  --bg: #0b0b0d;
  --panel: #141418;
  --ink: #edeae4;
  --ink-dim: #8e8a82;
  --ink-faint: #5a5852;
  --brand: oklch(0.62 0.17 30);
  --brand-ink: oklch(0.78 0.12 35);
  --rule: #26262c;
  --serif: 'Fraunces', Georgia, serif;
  --sans: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

---

## Animation

```
.fade-in { animation: fadeIn 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } }
```

Grid items use: `animation-delay: ${i * 0.03}s`

---

## Implementation Checklist

- Poster grid: always 6 col, 14px gap, 2:3 aspect, 4px Y-lift on hover
- Row items: fixed grid columns, background color swap on hover, left border accent on hover, left-padding shift (+10px)
- Eyebrows: colorize .num as brand-ink, .mark as brand, 11px mono, 0.2em letter-spacing
- All transitions: 0.2–0.4s ease-in-out, no drop shadows, no glows
- KPI blocks: mono label (9–10px faint), serif number (20–72px), vertical or horizontal stack

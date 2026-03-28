@AGENTS.md

# CineVault

Personal AI-powered media theater app.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Styling:** Tailwind CSS v4 with `@theme inline` design tokens
- **Linter/Formatter:** Biome (tabs, CRLF, double quotes)
- **Fonts:** Space Grotesk (headings), Inter (body)
- **Themes:** "Matinee" (light), "Night Screening" (dark) via next-themes

## API Architecture

- **TMDB** — Discovery (trending, popular), images (posters, backdrops, cast photos), title details
- **MDBList** — Multi-source ratings enrichment (IMDb, RT, Metacritic, Letterboxd, etc.), streaming availability
- **Claude** — AI features (Session 3)

All API keys are server-side only (`.env.local`).

## Key Patterns

- Server Components fetch data, Client Components handle interactivity
- `params` and `searchParams` are **Promises** in Next.js 16 — always `await` them
- Title URLs: `/title/{type}-{tmdbId}` (e.g., `/title/movie-550`, `/title/tv-1396`)
- TMDB images: `https://image.tmdb.org/t/p/{size}{path}` — use helpers in `constants.ts`
- Enrichment: TMDB for discovery + images, MDBList for ratings via `enrich.ts`

## Skills & Agents Strategy

### Auto-Invoking Skills (PRIMARY)

1. **`ui-ux-audit`** - BEFORE any UI/UX changes (mandatory)
   - Triggers: "UI", "UX", "design", "layout", "homepage", "page improvements"
   - Critical: Audit Matinee/Night Screening themes, media cards, carousels before modifying

2. **`ui-ux-designer`** - Design consultation and critique
   - Triggers: design critique requests, layout decisions
   - Use for: media card layouts, discovery page UX, title detail page design

3. **`qa-testing`** - After feature completion
   - Triggers: "testing", "test", "QA", "ready to commit"
   - Priority: API route tests (TMDB, MDBList, Claude), enrichment pipeline, search

4. **`debugger`** - Bug fixing and troubleshooting
   - Triggers: "error", "bug", "not working", "broken"
   - Common: API failures (TMDB rate limits, MDBList timeouts), Next.js 16 breaking changes

5. **`ai-guardrails-audit`** - AI safety, cost, and compliance
   - Triggers: "is my AI safe", "too expensive", "AI bill", "check my AI"
   - Critical: Claude API rate limiting (10 req/min), prompt injection on mood/roulette, cost monitoring

6. **`/simplify`** (built-in) - Code simplification
   - Triggers: File >150 lines, "refactor", "clean up"

### Official Plugins (always available)

- `/code-review` - Security and quality checks (API key exposure, XSS in search)
- `/commit` - Commit workflow
- `frontend-design` - Auto-invokes for UI work (anti-AI-slop guidance)
- `typescript-lsp` - Type checking (strict mode enforced)

### Add Later (when needed)

- `database-admin` - When adding persistence layer (currently local storage only)
- `devops-deployment` - When deploying to Vercel
- `council` - For complex architecture decisions (e.g., adding auth, database, or multi-user)
- `smoke-testing` - When deployment pipeline exists
- `seo-public-page` - If app becomes public-facing

### Workflow Pattern

**For new features:**
1. ui-ux-audit -> check existing state (if UI changes)
2. Implement code
3. ai-guardrails-audit -> if touching AI features (mood, roulette, summary)
4. /code-review -> security check (API keys, input validation)
5. qa-testing -> create tests
6. Pre-commit validation -> `npm run typecheck && npm run check && npm run build`
7. /commit

**For AI feature changes:**
1. ai-guardrails-audit -> review rate limits, cost, prompt safety
2. Implement changes
3. Test with edge cases (empty responses, API failures, prompt injection)
4. /code-review -> security check
5. qa-testing -> create tests

## Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run check        # Biome lint + format check
npm run check:fix    # Biome auto-fix
npm run typecheck    # TypeScript check
```

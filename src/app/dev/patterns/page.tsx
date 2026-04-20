import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { SectionHead } from "@/components/ui/section-head";

// ─── local helpers (this file only — no new component files per coordination) ───

function SectionWrapper({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<section className="border-b border-rule py-10 md:py-14">
			<Eyebrow className="mb-6 block">{label}</Eyebrow>
			{children}
		</section>
	);
}

function SwatchLabel({ children }: { children: React.ReactNode }) {
	return (
		<span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.2em] text-ink-dim">
			{children}
		</span>
	);
}

function Swatch({ token, label }: { token: string; label: string }) {
	return (
		<div className="flex flex-col items-start">
			<div className="h-10 w-full border border-rule" style={{ background: `var(${token})` }} />
			<SwatchLabel>{label}</SwatchLabel>
		</div>
	);
}

function MockPoster({ className }: { className?: string }) {
	return <div className={`aspect-[2/3] border border-rule bg-panel ${className ?? ""}`} />;
}

function AnnotationNote({ children }: { children: React.ReactNode }) {
	return (
		<p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-dim">↳ {children}</p>
	);
}

// ─── page ────────────────────────────────────────────────────────────────────

export default function DevPatternsPage() {
	if (process.env.NODE_ENV === "production") {
		notFound();
	}

	return (
		<main className="mx-auto max-w-6xl px-5 pb-16 md:px-12">
			<div className="py-12">
				<Eyebrow num="DEV">Canonical primitive reference</Eyebrow>
				<h1 className="mt-3 font-serif text-[44px] font-medium leading-none tracking-[-0.02em]">
					Pattern <em className="italic text-brand-ink">library</em>
				</h1>
				<p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-dim">
					Visual source-of-truth · dev-only · break here first
				</p>
			</div>

			{/* ─── 1. TOKENS ─────────────────────────────────────────────────── */}
			<SectionWrapper label="01 / Tokens">
				<div className="space-y-6">
					<div>
						<SwatchLabel>Background</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
							<Swatch token="--background" label="--bg" />
							<Swatch token="--bg-alt" label="--bg-2" />
							<Swatch token="--surface" label="--panel" />
							<Swatch token="--surface-raised" label="--panel-2" />
						</div>
					</div>
					<div>
						<SwatchLabel>Ink ramp</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
							<Swatch token="--ink" label="--ink" />
							<Swatch token="--ink-2" label="--ink-2" />
							<Swatch token="--ink-dim" label="--ink-dim" />
							<Swatch token="--ink-faint" label="--ink-faint" />
							<Swatch token="--ink-whisper" label="--ink-whisper" />
						</div>
					</div>
					<div>
						<SwatchLabel>Rules</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
							<Swatch token="--rule" label="--rule" />
							<Swatch token="--rule-2" label="--rule-2" />
						</div>
					</div>
					<div>
						<SwatchLabel>Brand ember</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
							<Swatch token="--brand" label="--brand" />
							<Swatch token="--brand-ink" label="--brand-ink" />
							<Swatch token="--brand-dim" label="--brand-dim" />
						</div>
					</div>
					<div>
						<SwatchLabel>Live signal (teal — streamable only)</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
							<Swatch token="--live" label="--live" />
						</div>
					</div>
					<div>
						<SwatchLabel>Rating (scoped exception — score-ring / rating-badge only)</SwatchLabel>
						<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
							<Swatch token="--rating-great" label="--rating-great" />
							<Swatch token="--rating-good" label="--rating-good" />
							<Swatch token="--rating-meh" label="--rating-meh" />
							<Swatch token="--rating-bad" label="--rating-bad" />
						</div>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 2. TYPE RAMP ───────────────────────────────────────────────── */}
			<SectionWrapper label="02 / Type ramp">
				<div className="space-y-8">
					<div>
						<SwatchLabel>Hero H1 — clamp(64px, 8vw, 112px) · serif 500 · LH 0.9</SwatchLabel>
						<p
							className="mt-2 font-serif font-medium leading-[0.9] tracking-[-0.035em]"
							style={{ fontSize: "clamp(64px, 8vw, 112px)" }}
						>
							Cine<em className="italic text-brand-ink">Vault</em>
						</p>
					</div>
					<div>
						<SwatchLabel>Section head H2 — 44px · serif 500 · LH 1</SwatchLabel>
						<h2 className="mt-2 font-serif text-[44px] font-medium leading-none tracking-[-0.02em]">
							Your <em className="italic text-brand-ink">watchlist</em>
						</h2>
					</div>
					<div>
						<SwatchLabel>Body — 15px · Inter · LH 1.55</SwatchLabel>
						<p className="mt-2 text-[15px] leading-[1.55] text-ink-2">
							A personal media theater built for the way you actually watch — across streaming, time
							zones, and moods. No algorithm. Just taste.
						</p>
					</div>
					<div>
						<SwatchLabel>Serif italic — 16–18px (taglines / synopsis)</SwatchLabel>
						<p className="mt-2 font-serif text-[18px] italic leading-[1.4] text-ink-2">
							Cinema is a mirror by which we often see ourselves.
						</p>
					</div>
					<div>
						<SwatchLabel>Mono eyebrow — 11px · 0.2em tracking · uppercase</SwatchLabel>
						<span className="mt-2 block font-mono text-[11px] uppercase tracking-[0.2em] text-ink-dim">
							<span className="text-brand-ink">/03/</span> Recently watched
						</span>
					</div>
					<div>
						<SwatchLabel>Mono label — 10px · 0.14em tracking · uppercase</SwatchLabel>
						<span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
							2h 14m · Drama · 2024
						</span>
					</div>
					<div>
						<SwatchLabel>Small mono subscript — 10px · 0.12em tracking</SwatchLabel>
						<span className="mt-2 block font-mono text-[10px] tracking-[0.12em] text-ink-faint">
							8.4 · imdb
						</span>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 3. EYEBROW PATTERN ─────────────────────────────────────────── */}
			<SectionWrapper label="03 / Eyebrow pattern">
				<div className="space-y-4">
					<div>
						<AnnotationNote>Variant A — numbered index</AnnotationNote>
						<Eyebrow num="/04/" className="mt-1">
							Trending now
						</Eyebrow>
					</div>
					<div>
						<AnnotationNote>Variant B — file · label of record</AnnotationNote>
						<Eyebrow className="mt-1">
							File · <span className="text-ink">Label of record</span>
						</Eyebrow>
					</div>
					<div>
						<AnnotationNote>Variant C — mark dot + label · sub</AnnotationNote>
						<Eyebrow mark className="mt-1">
							Label · <span className="text-ink-faint">sub</span>
						</Eyebrow>
					</div>
					<div>
						<AnnotationNote>Small size (10px)</AnnotationNote>
						<Eyebrow size="sm" num="09" className="mt-1">
							Compact eyebrow
						</Eyebrow>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 4. SECTION HEAD ────────────────────────────────────────────── */}
			<SectionWrapper label="04 / Section head">
				<div className="space-y-12">
					<div>
						<AnnotationNote>With number + italic accent + count</AnnotationNote>
						<SectionHead
							num={1}
							eyebrow="Top picks"
							title="Your"
							titleItalic="watchlist"
							count={24}
							className="mt-4"
						/>
					</div>
					<div>
						<AnnotationNote>Numberless + see-all</AnnotationNote>
						<SectionHead
							eyebrow="Because you watched"
							title="You might"
							titleItalic="also like"
							onSeeAll={() => undefined}
							className="mt-4"
						/>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 5. BUTTONS ─────────────────────────────────────────────────── */}
			<SectionWrapper label="05 / Buttons">
				<div className="space-y-6">
					{(["sm", "md", "lg"] as const).map((size) => (
						<div key={size} className="space-y-2">
							<SwatchLabel>Size: {size}</SwatchLabel>
							<div className="flex flex-wrap gap-3">
								<Button variant="primary" size={size}>
									Primary
								</Button>
								<Button variant="ghost" size={size}>
									Ghost
								</Button>
								<Button variant="live" size={size}>
									Live
								</Button>
								<Button variant="danger-ghost" size={size}>
									Danger ghost
								</Button>
							</div>
						</div>
					))}
					<div className="space-y-1">
						<AnnotationNote>primary — bg-brand CTA, one per section max</AnnotationNote>
						<AnnotationNote>ghost — low-hierarchy utility (transparent, ink-dim)</AnnotationNote>
						<AnnotationNote>
							live — teal --live token, streamable/available-NOW actions only
						</AnnotationNote>
						<AnnotationNote>
							danger-ghost — red hover for destructive actions (Disconnect, Logout)
						</AnnotationNote>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 6. FILTER PILL GROUP ───────────────────────────────────────── */}
			<SectionWrapper label="06 / Filter pill group">
				<div className="space-y-4">
					<div className="inline-flex border border-rule">
						{["All", "Movies", "TV", "Anime"].map((label, i) => (
							<button
								key={label}
								type="button"
								className={[
									"border-0 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors",
									i < 3 ? "border-r border-rule" : "",
									i === 0 ? "bg-brand text-white" : "bg-transparent text-ink-dim hover:text-ink",
								].join(" ")}
							>
								{label}
							</button>
						))}
					</div>
					<AnnotationNote>
						Butted pills · dividing borders · active: bg-brand white text · inactive: transparent
						ink-dim
					</AnnotationNote>
				</div>
			</SectionWrapper>

			{/* ─── 7. CARDS ───────────────────────────────────────────────────── */}
			<SectionWrapper label="07 / Cards">
				<div className="space-y-12">
					{/* Grid card */}
					<div>
						<SwatchLabel>Grid card — 2:3 poster + title + meta</SwatchLabel>
						<div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-6">
							{[1, 2, 3, 4, 5, 6].map((i) => (
								<div key={i} className="group cursor-pointer">
									<div className="relative overflow-hidden border border-rule transition-[border-color] duration-300 group-hover:border-brand">
										<MockPoster />
										<div className="absolute bottom-0 left-0 right-0 p-2">
											<span className="font-mono text-[10px] tracking-[0.12em] text-brand-ink">
												8.{i}
											</span>
										</div>
									</div>
									<div className="mt-2">
										<p className="line-clamp-1 text-[15px] leading-[1.2] text-ink transition-colors group-hover:text-brand-ink">
											Title {i}
										</p>
										<p className="mt-0.5 font-mono text-[10px] tracking-[0.12em] text-ink-faint">
											2024
										</p>
									</div>
								</div>
							))}
						</div>
						<AnnotationNote>
							6-col grid · 2:3 aspect · hover: border-brand + lift 4px + title brand-ink
						</AnnotationNote>
					</div>

					{/* Row card */}
					<div>
						<SwatchLabel>
							Row card — 72×108 poster + body + KPI + CTA (border-left accent on hover)
						</SwatchLabel>
						<div className="mt-4 space-y-px">
							{[1, 2].map((i) => (
								<div
									key={i}
									className="group grid items-center gap-6 border-l-2 border-rule bg-panel p-4 transition-all duration-200 hover:border-brand hover:bg-panel-2 hover:pl-8"
									style={{ gridTemplateColumns: "72px 1fr auto auto" }}
								>
									<div
										className="border border-rule bg-panel-2"
										style={{ width: 72, height: 108 }}
									/>
									<div>
										<p className="text-[24px] font-medium leading-none text-ink">Film title {i}</p>
										<p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-dim">
											Drama · 2024 · 2h 14m
										</p>
										<p className="mt-2 text-[13px] italic text-ink-dim">
											Added because you loved Oppenheimer
										</p>
									</div>
									<div className="text-right">
										<p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
											Score
										</p>
										<p className="font-serif text-[36px] font-medium leading-none text-brand-ink">
											8.{i}
										</p>
									</div>
									<Button variant="ghost" size="sm">
										Add
									</Button>
								</div>
							))}
						</div>
						<AnnotationNote>
							Hover: bg panel-2 · border-left brand · indent +10px · 0.2s transition
						</AnnotationNote>
					</div>

					{/* Spotlight card */}
					<div>
						<SwatchLabel>Spotlight featured — big card</SwatchLabel>
						<Card className="mt-4 overflow-hidden">
							<div className="grid md:grid-cols-[280px_1fr]">
								<MockPoster className="h-[420px] md:h-auto" />
								<div className="p-8">
									<Eyebrow mark>Featured pick</Eyebrow>
									<h3
										className="mt-3 font-serif font-medium leading-[0.9] tracking-[-0.03em]"
										style={{ fontSize: "clamp(36px, 5vw, 56px)" }}
									>
										The <em className="italic text-brand-ink">Brutalist</em>
									</h3>
									<p className="mt-4 font-serif text-[18px] italic leading-[1.4] text-ink-2">
										An architect's uncompromising vision collides with the limits of a new world.
									</p>
									<div className="mt-6 flex flex-wrap gap-2">
										{["Drama", "History", "2024"].map((tag) => (
											<span
												key={tag}
												className="border border-rule px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-dim"
											>
												{tag}
											</span>
										))}
									</div>
									<div className="mt-6 flex gap-3">
										<Button variant="primary">Add to watchlist</Button>
										<Button variant="ghost">Details</Button>
									</div>
								</div>
							</div>
						</Card>
					</div>

					{/* Rail / Known For card */}
					<div>
						<SwatchLabel>Known For / Rail card — compact with fade-edge rail context</SwatchLabel>
						<div className="relative mt-4 overflow-hidden">
							<div className="flex gap-4 overflow-x-auto pb-2">
								{[1, 2, 3, 4, 5].map((i) => (
									<div key={i} className="w-[120px] flex-none cursor-pointer group">
										<div className="relative overflow-hidden border border-rule transition-[border-color] group-hover:border-brand">
											<MockPoster />
										</div>
										<p className="mt-2 line-clamp-1 text-[13px] leading-[1.2] text-ink">
											Known title {i}
										</p>
										<p className="font-mono text-[10px] tracking-[0.12em] text-ink-faint">
											Director
										</p>
									</div>
								))}
							</div>
							{/* fade edge — canonical rail pattern */}
							<div
								className="pointer-events-none absolute inset-y-0 right-0 w-16"
								style={{ background: "linear-gradient(to right, transparent, var(--background))" }}
							/>
						</div>
						<AnnotationNote>
							Horizontal scroll rail · fade-out gradient right edge (bg token) · 120px cards
						</AnnotationNote>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 8. KPI LEDGER ──────────────────────────────────────────────── */}
			<SectionWrapper label="08 / KPI ledger">
				<div className="space-y-8">
					<div>
						<SwatchLabel>4-col mono label + serif number</SwatchLabel>
						<div className="mt-4 grid grid-cols-2 gap-4 border border-rule p-6 md:grid-cols-4">
							{[
								{ label: "Watched", val: "312" },
								{ label: "Hours", val: "624" },
								{ label: "Directors", val: "89" },
								{ label: "Countries", val: "34" },
							].map(({ label, val }) => (
								<div key={label} className="border-r border-rule last:border-r-0 pr-4 last:pr-0">
									<p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-faint">
										{label}
									</p>
									<p className="mt-1 font-serif text-[36px] font-medium leading-none text-ink">
										{val}
									</p>
								</div>
							))}
						</div>
					</div>
					<div>
						<SwatchLabel>With sub-line</SwatchLabel>
						<div className="mt-4 grid grid-cols-2 gap-4 border border-rule p-6 md:grid-cols-4">
							{[
								{ label: "Top genre", val: "Drama", sub: "42%" },
								{ label: "Best year", val: "2023", sub: "67 titles" },
								{ label: "Avg score", val: "7.8", sub: "imdb" },
								{ label: "Streak", val: "14", sub: "days" },
							].map(({ label, val, sub }) => (
								<div key={label} className="border-r border-rule last:border-r-0 pr-4 last:pr-0">
									<p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-faint">
										{label}
									</p>
									<p className="mt-1 font-serif text-[36px] font-medium leading-none text-ink">
										{val}
									</p>
									<p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-ink-dim">
										{sub}
									</p>
								</div>
							))}
						</div>
					</div>
				</div>
			</SectionWrapper>

			{/* ─── 9. EMPTY STATE ─────────────────────────────────────────────── */}
			<SectionWrapper label="09 / Empty state">
				<div className="mt-4 border-t border-dashed border-rule py-20 text-center">
					<p className="font-serif text-[22px] italic leading-[1.4] text-ink-dim">
						Nothing here yet.
					</p>
					<p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">
						Add titles to your watchlist to see them here
					</p>
				</div>
				<AnnotationNote>
					Dashed top border · large italic serif · mono hint · centered
				</AnnotationNote>
			</SectionWrapper>

			{/* ─── 10. LOADING STATE ──────────────────────────────────────────── */}
			<SectionWrapper label="10 / Loading state">
				<div className="mt-4 flex flex-col items-center gap-4 py-16">
					<div
						className="h-6 w-6 rounded-full border-2 border-rule border-t-ink-dim"
						style={{ animation: "spin 1s linear infinite" }}
					/>
					<p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">
						Loading titles…
					</p>
				</div>
				<AnnotationNote>
					Subtle spinner (border-t-ink-dim on rule border) · no glow · mono caption
				</AnnotationNote>
				<style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
			</SectionWrapper>

			{/* ─── 11. ERROR STATE ────────────────────────────────────────────── */}
			<SectionWrapper label="11 / Error state">
				<div className="mt-4 py-16 text-center">
					<Eyebrow className="justify-center">Service unavailable</Eyebrow>
					<h2 className="mt-4 font-serif text-[44px] font-medium italic leading-none tracking-[-0.02em] text-ink">
						Something went <em className="text-brand-ink">wrong</em>
					</h2>
					<p className="mx-auto mt-6 max-w-md font-serif text-[18px] italic leading-[1.4] text-ink-dim">
						We couldn&apos;t load your data. Check your connection and try again.
					</p>
					<div className="mt-8">
						<Button variant="ghost">Retry</Button>
					</div>
				</div>
				<AnnotationNote>
					Mono eyebrow · serif italic H2 · serif body · ghost retry button
				</AnnotationNote>
			</SectionWrapper>

			{/* ─── 12. HOVER STATES ───────────────────────────────────────────── */}
			<SectionWrapper label="12 / Hover states (annotated)">
				<div className="mt-4 space-y-6">
					<div className="grid gap-4 md:grid-cols-2">
						<div>
							<SwatchLabel>Poster card hover</SwatchLabel>
							<div className="mt-2 w-28 cursor-pointer group">
								<div className="relative overflow-hidden border border-brand transition-[border-color] duration-300">
									<MockPoster />
								</div>
								<p className="mt-2 text-[15px] text-brand-ink">Hover title</p>
							</div>
							<AnnotationNote>border → brand · translateY -4px · title → brand-ink</AnnotationNote>
						</div>
						<div>
							<SwatchLabel>Row card hover</SwatchLabel>
							<div
								className="mt-2 grid cursor-pointer items-center gap-4 border-l-2 border-brand bg-panel-2 pl-8 py-3 pr-4"
								style={{ gridTemplateColumns: "48px 1fr" }}
							>
								<div className="h-[72px] w-12 border border-rule bg-panel" />
								<p className="text-[15px] text-ink">Row title (hover)</p>
							</div>
							<AnnotationNote>
								border-left → brand · bg → panel-2 · padding-left +10px
							</AnnotationNote>
						</div>
						<div>
							<SwatchLabel>Platform card hover</SwatchLabel>
							<Card className="mt-2 cursor-pointer border-brand p-4 transition-all">
								<p className="text-[13px] text-ink">Platform card (hover)</p>
							</Card>
							<AnnotationNote>border → brand · translateY -4px · bg scale + darken</AnnotationNote>
						</div>
						<div>
							<SwatchLabel>Nav link hover (active)</SwatchLabel>
							<div className="mt-2 inline-flex flex-col gap-1">
								<span className="relative font-mono text-[11px] uppercase tracking-[0.18em] text-ink">
									Active link
									<span className="absolute -bottom-1 left-0 h-px w-full bg-brand" />
								</span>
							</div>
							<AnnotationNote>
								1px solid brand underline at bottom -4px · color transition 0.15s
							</AnnotationNote>
						</div>
					</div>
					<div className="border-t border-rule pt-4">
						<AnnotationNote>
							All hover transitions: 0.2–0.4s ease-in-out · no drop shadows · no glows (except
							--live dot)
						</AnnotationNote>
					</div>
				</div>
			</SectionWrapper>
		</main>
	);
}

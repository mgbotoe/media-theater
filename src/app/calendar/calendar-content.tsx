"use client";

import { Loader2, Tv } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CalendarEpisode } from "@/app/api/trakt/calendar/route";
import { updateStoredToken, useAuth } from "@/lib/hooks/use-auth";
import { CalendarDayGroup } from "./calendar-day-group";
import { useDismissedShowIds } from "./use-dismissed-ids";

type DateRange = "week" | "2weeks" | "month";

const RANGE_LABEL: Record<DateRange, string> = {
	week: "This Week",
	"2weeks": "2 Weeks",
	month: "Month",
};

/**
 * Compute past/future days from today for each range.
 * - 'week' — Sunday (start of calendar week) through Saturday
 * - '2weeks' — this week's Sunday through next week's Saturday
 * - 'month' — 1st through last day of current calendar month
 */
function getRangeDays(range: DateRange): { past: number; future: number } {
	const now = new Date();
	const dow = now.getDay(); // 0 = Sunday … 6 = Saturday
	const dom = now.getDate();
	const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

	if (range === "week") return { past: dow, future: 6 - dow };
	if (range === "2weeks") return { past: dow, future: 6 - dow + 7 };
	return { past: dom - 1, future: daysInMonth - dom };
}

function groupByDay(episodes: CalendarEpisode[]): Map<string, CalendarEpisode[]> {
	const groups = new Map<string, CalendarEpisode[]>();
	for (const ep of episodes) {
		const day = new Date(ep.airsAt).toLocaleDateString("en-CA"); // YYYY-MM-DD
		const existing = groups.get(day);
		if (existing) existing.push(ep);
		else groups.set(day, [ep]);
	}
	return groups;
}

function getDayLabel(dateStr: string): { label: string; isToday: boolean; isPast: boolean } {
	const date = new Date(dateStr + "T12:00:00");
	const today = new Date();
	today.setHours(12, 0, 0, 0);
	const diff = Math.round((date.getTime() - today.getTime()) / 86400000);

	if (diff === 0) return { label: "Today", isToday: true, isPast: false };
	if (diff === -1) return { label: "Yesterday", isToday: false, isPast: true };
	if (diff === 1) return { label: "Tomorrow", isToday: false, isPast: false };

	const label = date.toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
	return { label, isToday: false, isPast: diff < 0 };
}

export function CalendarContent() {
	const { token, isAuthenticated } = useAuth();
	const [episodes, setEpisodes] = useState<CalendarEpisode[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [range, setRange] = useState<DateRange>("2weeks");
	const [filterShow, setFilterShow] = useState<number | null>(null);
	const fetchedRef = useRef(false);
	const dismissedIds = useDismissedShowIds(token);

	const fetchCalendar = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const { past, future } = getRangeDays(range);
			const headers: Record<string, string> = {};
			if (token) headers.Authorization = `Bearer ${token}`;
			const res = await fetch(`/api/trakt/calendar?past=${past}&future=${future}`, {
				headers,
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const data = await res.json();
			if (data.newToken) updateStoredToken(data.newToken);
			setEpisodes(data.episodes ?? []);
		} catch {
			setError("Couldn't load your calendar. Try again.");
		} finally {
			setLoading(false);
		}
	}, [token, range]);

	useEffect(() => {
		if (fetchedRef.current) return;
		fetchedRef.current = true;
		fetchCalendar();
	}, [fetchCalendar]);

	// Re-fetch when range changes (after initial load)
	useEffect(() => {
		if (!fetchedRef.current) return;
		fetchedRef.current = false;
		fetchCalendar();
	}, [range]); // eslint-disable-line react-hooks/exhaustive-deps

	const filtered = useMemo(() => {
		let result = episodes.filter((ep) => !dismissedIds.has(ep.showTmdbId));
		if (filterShow !== null) result = result.filter((ep) => ep.showTmdbId === filterShow);
		return result;
	}, [episodes, dismissedIds, filterShow]);

	const dayGroups = useMemo(() => groupByDay(filtered), [filtered]);
	// Sort descending — latest upcoming date at top. Matches how Dina scans
	// the calendar: glance at the top to see the furthest-out episode and
	// work down toward today/recent.
	const sortedDays = useMemo(
		() => [...dayGroups.keys()].sort((a, b) => b.localeCompare(a)),
		[dayGroups],
	);

	const uniqueShows = useMemo(() => {
		const shows = new Map<number, string>();
		for (const ep of episodes) {
			if (!shows.has(ep.showTmdbId)) shows.set(ep.showTmdbId, ep.showTitle);
		}
		return [...shows.entries()].sort((a, b) => a[1].localeCompare(b[1]));
	}, [episodes]);

	const isPublicView = !isAuthenticated;

	// Stats block — mono meta line: N episodes · M shows · next {day}
	const uniqueFilteredShows = useMemo(() => {
		const s = new Set<number>();
		for (const ep of filtered) s.add(ep.showTmdbId);
		return s.size;
	}, [filtered]);
	const nextAiringLabel = useMemo(() => {
		const now = Date.now();
		const future = filtered
			.map((ep) => new Date(ep.airsAt).getTime())
			.filter((t) => Number.isFinite(t) && t >= now)
			.sort((a, b) => a - b);
		if (future.length === 0) return null;
		return new Date(future[0]).toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
	}, [filtered]);

	return (
		<div>
			{/* Meta stats line — mirrors INDEX template stat ribbon */}
			{!loading && !error && filtered.length > 0 && (
				<div className="mb-5 font-mono text-[10px] tracking-[0.18em] text-ink-dim uppercase">
					{filtered.length} episode{filtered.length === 1 ? "" : "s"} · {uniqueFilteredShows} show
					{uniqueFilteredShows === 1 ? "" : "s"}
					{nextAiringLabel && (
						<>
							<span className="text-ink-whisper"> · </span>
							<span>Next {nextAiringLabel}</span>
						</>
					)}
				</div>
			)}

			{/* Controls row */}
			<div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
				{/* Show filter */}
				{uniqueShows.length > 1 && (
					<div className="relative">
						<select
							value={filterShow ?? ""}
							onChange={(e) => setFilterShow(e.target.value ? Number(e.target.value) : null)}
							className="w-full appearance-none border border-rule bg-panel px-3.5 py-2 pr-9 font-mono text-[11px] tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink-dim focus:border-brand focus:outline-none sm:w-auto sm:min-w-[220px] [&>option]:bg-panel [&>option]:normal-case [&>option]:text-ink"
						>
							<option value="">All Shows ({uniqueShows.length})</option>
							{uniqueShows.map(([tmdbId, title]) => (
								<option key={tmdbId} value={tmdbId}>
									{title}
								</option>
							))}
						</select>
						<div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-ink-faint">
							▾
						</div>
					</div>
				)}

				{/* Range toggle */}
				<div className="flex gap-0 border border-rule">
					{(Object.entries(RANGE_LABEL) as [DateRange, string][]).map(([key, label]) => (
						<button
							key={key}
							type="button"
							onClick={() => setRange(key)}
							className={`border-r border-rule px-4 py-2 font-mono text-[11px] tracking-[0.18em] uppercase transition-all last:border-r-0 ${
								range === key
									? "bg-brand text-background"
									: "text-ink-dim hover:bg-panel hover:text-ink"
							}`}
						>
							{label}
						</button>
					))}
				</div>
			</div>

			{/* Content */}
			{loading ? (
				<div className="mt-16 flex flex-col items-center gap-3">
					<Loader2 className="h-4 w-4 animate-spin text-ink-faint" />
					<p className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						Loading your schedule…
					</p>
				</div>
			) : error ? (
				<div className="mt-16 text-center">
					<p className="font-serif text-xl italic text-ink-dim">{error}</p>
					<button
						type="button"
						onClick={() => {
							fetchedRef.current = false;
							fetchCalendar();
						}}
						className="mt-4 inline-flex items-center gap-2 border border-rule px-4 py-2 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase transition-all hover:border-brand hover:text-brand-ink"
					>
						Retry
					</button>
				</div>
			) : filtered.length === 0 ? (
				<div className="mt-16 flex flex-col items-center gap-4 border-t border-dashed border-rule pt-20 text-center">
					<Tv className="h-10 w-10 text-ink-faint" />
					<h2 className="font-serif text-2xl italic text-ink-dim">All caught up.</h2>
					<p className="max-w-sm font-mono text-[11px] tracking-[0.18em] text-ink-faint uppercase">
						{episodes.length > 0
							? "No episodes match your filter."
							: "None of your shows have episodes in this range."}
					</p>
					<Link
						href="/search?type=tv"
						className="mt-2 font-mono text-[11px] tracking-[0.2em] text-brand-ink uppercase hover:text-brand"
					>
						Browse TV shows →
					</Link>
				</div>
			) : (
				<div className="mt-6 space-y-8">
					{sortedDays.map((dateStr) => {
						const eps = dayGroups.get(dateStr) ?? [];
						const { label, isToday, isPast } = getDayLabel(dateStr);
						return (
							<CalendarDayGroup
								key={dateStr}
								dateStr={dateStr}
								label={label}
								isToday={isToday}
								isPast={isPast}
								episodes={eps}
							/>
						);
					})}
				</div>
			)}
		</div>
	);
}

"use client";

import { Loader2, Tv } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CalendarEpisode } from "@/app/api/trakt/calendar/route";
import { updateStoredToken, useAuth } from "@/lib/hooks/use-auth";
import { CalendarDayGroup } from "./calendar-day-group";
import { CalendarDayPills } from "./calendar-day-pills";
import { useDismissedShowIds } from "./use-dismissed-ids";

type DateRange = "week" | "2weeks" | "month";

const RANGE_CONFIG: Record<DateRange, { past: number; future: number; label: string }> = {
	week: { past: 3, future: 7, label: "This Week" },
	"2weeks": { past: 7, future: 14, label: "2 Weeks" },
	month: { past: 7, future: 30, label: "Month" },
};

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
			const cfg = RANGE_CONFIG[range];
			const headers: Record<string, string> = {};
			if (token) headers.Authorization = `Bearer ${token}`;
			const res = await fetch(`/api/trakt/calendar?past=${cfg.past}&future=${cfg.future}`, {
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

	return (
		<div>
			{/* Controls row */}
			<div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
				{/* Show filter */}
				{uniqueShows.length > 1 && (
					<div className="relative">
						<select
							value={filterShow ?? ""}
							onChange={(e) => setFilterShow(e.target.value ? Number(e.target.value) : null)}
							className="w-full appearance-none rounded-lg border border-border bg-black/[0.06] px-3.5 py-2 pr-9 text-sm font-medium text-text-primary transition-colors focus:border-accent-teal focus:outline-none sm:w-auto sm:min-w-[220px] [&>option]:bg-surface-primary [&>option]:text-text-primary"
						>
							<option value="">All Shows ({uniqueShows.length})</option>
							{uniqueShows.map(([tmdbId, title]) => (
								<option key={tmdbId} value={tmdbId}>
									{title}
								</option>
							))}
						</select>
						<div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-text-muted">
							▾
						</div>
					</div>
				)}

				{/* Range toggle */}
				<div className="flex gap-1 rounded-lg border border-border bg-surface-elevated p-1">
					{(Object.entries(RANGE_CONFIG) as [DateRange, (typeof RANGE_CONFIG)[DateRange]][]).map(
						([key, cfg]) => (
							<button
								key={key}
								type="button"
								onClick={() => setRange(key)}
								className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
									range === key
										? "bg-accent-teal text-white"
										: "text-text-muted hover:text-text-primary"
								}`}
							>
								{cfg.label}
							</button>
						),
					)}
				</div>
			</div>

			{/* Day pills */}
			{!loading && sortedDays.length > 0 && (
				<CalendarDayPills
					days={sortedDays.map((d) => ({
						dateStr: d,
						...getDayLabel(d),
						count: dayGroups.get(d)?.length ?? 0,
					}))}
				/>
			)}

			{/* Content */}
			{loading ? (
				<div className="mt-16 flex flex-col items-center gap-3">
					<Loader2 className="h-8 w-8 animate-spin text-accent-teal/40" />
					<p className="text-sm text-text-muted">Loading your schedule...</p>
				</div>
			) : error ? (
				<div className="mt-16 text-center">
					<p className="text-sm text-text-muted">{error}</p>
					<button
						type="button"
						onClick={() => {
							fetchedRef.current = false;
							fetchCalendar();
						}}
						className="mt-3 rounded-lg bg-accent-teal/15 px-4 py-2 text-sm font-semibold text-accent-teal"
					>
						Retry
					</button>
				</div>
			) : filtered.length === 0 ? (
				<div className="mt-16 flex flex-col items-center gap-3 text-center">
					<Tv className="h-12 w-12 text-text-muted/20" />
					<h2 className="font-heading text-xl font-bold text-text-primary">All caught up</h2>
					<p className="max-w-sm text-sm text-text-secondary">
						{episodes.length > 0
							? "No episodes match your filter."
							: "None of your shows have episodes in this range."}
					</p>
					<Link href="/search?type=tv" className="mt-2 text-sm text-accent-teal hover:underline">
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

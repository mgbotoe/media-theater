"use client";

import { CalendarDays, Loader2, LogIn, Tv } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CalendarEpisode } from "@/app/api/trakt/calendar/route";
import { AnimateIn } from "@/components/ui/animate-in";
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
		if (!token) return;
		setLoading(true);
		setError(null);
		try {
			const cfg = RANGE_CONFIG[range];
			const res = await fetch(`/api/trakt/calendar?past=${cfg.past}&future=${cfg.future}`, {
				headers: { Authorization: `Bearer ${token}` },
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
		if (!isAuthenticated || !token) {
			setLoading(false);
			return;
		}
		if (fetchedRef.current) return;
		fetchedRef.current = true;
		fetchCalendar();
	}, [isAuthenticated, token, fetchCalendar]);

	// Re-fetch when range changes (after initial load)
	useEffect(() => {
		if (!isAuthenticated || !token || !fetchedRef.current) return;
		fetchedRef.current = false;
		fetchCalendar();
	}, [range]); // eslint-disable-line react-hooks/exhaustive-deps

	const filtered = useMemo(() => {
		let result = episodes.filter((ep) => !dismissedIds.has(ep.showTmdbId));
		if (filterShow !== null) result = result.filter((ep) => ep.showTmdbId === filterShow);
		return result;
	}, [episodes, dismissedIds, filterShow]);

	const dayGroups = useMemo(() => groupByDay(filtered), [filtered]);
	const sortedDays = useMemo(
		() => [...dayGroups.keys()].sort((a, b) => a.localeCompare(b)),
		[dayGroups],
	);

	const uniqueShows = useMemo(() => {
		const shows = new Map<number, string>();
		for (const ep of episodes) {
			if (!shows.has(ep.showTmdbId)) shows.set(ep.showTmdbId, ep.showTitle);
		}
		return [...shows.entries()].sort((a, b) => a[1].localeCompare(b[1]));
	}, [episodes]);

	// Not authenticated
	if (!isAuthenticated) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 pt-14 text-center">
				<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-teal/10">
					<CalendarDays className="h-8 w-8 text-accent-teal" />
				</div>
				<h1 className="font-heading text-2xl font-bold text-text-primary">Track your shows</h1>
				<p className="max-w-md text-sm text-text-secondary">
					Connect your Trakt account to see upcoming episodes for shows you watch.
				</p>
				<Link
					href="/settings"
					className="mt-2 inline-flex items-center gap-2 rounded-lg bg-accent-teal px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-teal/80"
				>
					<LogIn className="h-4 w-4" />
					Go to Settings
				</Link>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-[1000px] px-4 pt-20 pb-24 md:px-8">
			{/* Header */}
			<AnimateIn>
				<div className="flex items-center justify-between">
					<div>
						<p className="text-[11px] font-semibold uppercase tracking-[2px] text-accent-teal">
							Calendar
						</p>
						<h1 className="mt-1 font-heading text-3xl font-bold text-text-primary md:text-4xl">
							Coming Up
						</h1>
					</div>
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
			</AnimateIn>

			{/* Show filter */}
			{uniqueShows.length > 1 && (
				<div className="mt-4 flex flex-wrap gap-1.5">
					<button
						type="button"
						onClick={() => setFilterShow(null)}
						className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
							filterShow === null
								? "bg-accent-teal text-white"
								: "bg-white/[0.06] text-text-muted hover:text-text-primary"
						}`}
					>
						All Shows
					</button>
					{uniqueShows.map(([tmdbId, title]) => (
						<button
							key={tmdbId}
							type="button"
							onClick={() => setFilterShow(filterShow === tmdbId ? null : tmdbId)}
							className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
								filterShow === tmdbId
									? "bg-accent-teal text-white"
									: "bg-white/[0.06] text-text-muted hover:text-text-primary"
							}`}
						>
							{title}
						</button>
					))}
				</div>
			)}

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

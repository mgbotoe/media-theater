"use client";

import { Film, Tv } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { useAuth } from "@/lib/hooks/use-auth";
import { SectionLabel } from "./shared";

interface TraktStats {
	movies: { plays: number; watched: number; minutes: number; collected: number; ratings: number };
	shows: { watched: number; collected: number; ratings: number };
	episodes: {
		plays: number;
		watched: number;
		minutes: number;
		collected: number;
		ratings: number;
	};
	ratings: { total: number };
}

function formatMinutes(minutes: number): string {
	const days = Math.floor(minutes / 1440);
	const hours = Math.floor((minutes % 1440) / 60);
	if (days > 0) return `${days}d ${hours}h`;
	return `${hours}h`;
}

export function StatsTraktProfile() {
	const { token } = useAuth();
	const [stats, setStats] = useState<TraktStats | null>(null);

	useEffect(() => {
		if (!token) return;
		fetch("/api/trakt/stats", { headers: { Authorization: `Bearer ${token}` } })
			.then((res) => (res.ok ? res.json() : null))
			.then((data) => {
				if (data?.stats) setStats(data.stats);
			})
			.catch(() => {});
	}, [token]);

	if (!stats) return null;

	const items = [
		{
			icon: <Film className="h-4 w-4 text-accent-gold" />,
			label: "Movies Watched",
			value: stats.movies.watched,
			sub: formatMinutes(stats.movies.minutes),
		},
		{
			icon: <Tv className="h-4 w-4 text-accent-teal" />,
			label: "Shows Watched",
			value: stats.shows.watched,
			sub: `${stats.episodes.watched} episodes`,
		},
		{
			label: "Total Plays",
			value: stats.movies.plays + stats.episodes.plays,
			sub: formatMinutes(stats.movies.minutes + stats.episodes.minutes),
		},
		{
			label: "Ratings Given",
			value: stats.ratings.total,
			sub: `${stats.movies.collected + stats.shows.collected} collected`,
		},
	];

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-8 md:px-12 md:pt-12">
				<SectionLabel label="Trakt Profile" color="var(--accent-red)" />
				<h3 className="mt-2 font-heading text-2xl font-bold text-text-primary md:text-3xl">
					Your global Trakt stats
				</h3>
				<div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
					{items.map((item) => (
						<div
							key={item.label}
							className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 transition-all duration-300 hover:bg-white/[0.06]"
						>
							<div className="flex items-center gap-2">
								{item.icon}
								<span className="text-xs font-medium uppercase tracking-wide text-text-muted">
									{item.label}
								</span>
							</div>
							<p className="mt-2 font-heading text-3xl font-bold text-text-primary">
								{item.value.toLocaleString()}
							</p>
							<p className="mt-0.5 text-sm text-text-muted">{item.sub}</p>
						</div>
					))}
				</div>
			</section>
		</AnimateIn>
	);
}

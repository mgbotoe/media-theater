"use client";

import { CalendarDays, Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";

import { cn } from "@/lib/utils";
import { AnimeSeasonContent } from "./anime-season-content";
import { CalendarContent } from "./calendar-content";

type Tab = "shows" | "anime";

const TABS = [
	{ id: "shows" as const, label: "My Shows", icon: CalendarDays },
	{ id: "anime" as const, label: "Anime Season", icon: Sparkles },
];

function CalendarTabsInner() {
	const searchParams = useSearchParams();
	const initialTab = searchParams.get("tab") === "anime" ? "anime" : "shows";
	const [activeTab, setActiveTab] = useState<Tab>(initialTab);

	const handleTabChange = useCallback((tab: Tab) => {
		setActiveTab(tab);
		// Update URL without navigation
		const url = new URL(window.location.href);
		if (tab === "shows") {
			url.searchParams.delete("tab");
		} else {
			url.searchParams.set("tab", tab);
		}
		window.history.replaceState({}, "", url.toString());
	}, []);

	return (
		<div className="mx-auto max-w-[1000px] px-4 pt-20 pb-24 md:px-8">
			{/* Header + Tabs */}
			<div className="mb-8 border-b border-rule pb-6">
				<p className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
					/08/ Calendar
				</p>
				<h1 className="mt-3 font-serif text-4xl font-medium leading-none tracking-[-0.02em] text-ink md:text-6xl">
					{activeTab === "shows" ? (
						<>
							Coming <em className="italic text-brand-ink">up.</em>
						</>
					) : (
						<>
							Anime <em className="italic text-brand-ink">season.</em>
						</>
					)}
				</h1>

				{/* Tab switcher — editorial pill strip */}
				<div className="mt-6 inline-flex gap-0 rounded-sm border border-rule">
					{TABS.map((tab) => (
						<button
							key={tab.id}
							type="button"
							onClick={() => handleTabChange(tab.id)}
							className={cn(
								"flex items-center gap-2 border-r border-rule px-5 py-2.5 font-mono text-[11px] tracking-[0.18em] uppercase transition-all duration-200 last:border-r-0",
								activeTab === tab.id
									? "bg-brand text-background"
									: "text-ink-dim hover:bg-panel hover:text-ink",
							)}
						>
							<tab.icon className="h-3.5 w-3.5" />
							{tab.label}
						</button>
					))}
				</div>
			</div>

			{/* Tab content */}
			{activeTab === "shows" ? <CalendarContent /> : <AnimeSeasonContent />}
		</div>
	);
}

export function CalendarTabs() {
	return (
		<Suspense>
			<CalendarTabsInner />
		</Suspense>
	);
}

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
			<div className="mb-8">
				<p className="text-[11px] font-semibold uppercase tracking-[2px] text-accent-teal">
					Calendar
				</p>
				<h1 className="mt-1 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{activeTab === "shows" ? "Coming Up" : "Anime Season"}
				</h1>

				{/* Tab switcher */}
				<div className="mt-5 flex gap-1 rounded-xl border border-border bg-surface-elevated p-1">
					{TABS.map((tab) => (
						<button
							key={tab.id}
							type="button"
							onClick={() => handleTabChange(tab.id)}
							className={cn(
								"flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-medium transition-all duration-200",
								activeTab === tab.id
									? "bg-accent-teal text-white"
									: "text-text-muted hover:text-text-primary",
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

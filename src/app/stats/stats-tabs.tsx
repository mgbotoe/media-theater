"use client";

import { cn } from "@/lib/utils";

const TABS = [
	{ id: "overview", label: "Overview" },
	{ id: "ratings", label: "Ratings" },
	{ id: "patterns", label: "Patterns" },
	{ id: "year-review", label: "Year in Review" },
] as const;

export type StatsTab = (typeof TABS)[number]["id"];

interface StatsTabsProps {
	activeTab: StatsTab;
	onTabChange: (tab: StatsTab) => void;
}

export function StatsTabs({ activeTab, onTabChange }: StatsTabsProps) {
	return (
		<div className="flex gap-2 overflow-x-auto rounded-xl bg-surface p-1">
			{TABS.map((tab) => (
				<button
					key={tab.id}
					type="button"
					onClick={() => onTabChange(tab.id)}
					className={cn(
						"whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all",
						activeTab === tab.id
							? "bg-accent-purple text-white shadow-sm"
							: "text-text-muted hover:text-text-primary",
					)}
				>
					{tab.label}
				</button>
			))}
		</div>
	);
}

"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomeError({
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
			<AlertCircle className="h-12 w-12 text-accent-red" />
			<h2 className="font-heading text-2xl font-bold text-text-primary">Something went wrong</h2>
			<p className="max-w-md text-text-secondary">
				We couldn&apos;t load the latest movies and shows. This might be a temporary issue with our
				data providers.
			</p>
			<Button onClick={reset} variant="secondary">
				Try again
			</Button>
		</div>
	);
}

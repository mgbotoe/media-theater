"use client";

import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function TitleError({
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
			<AlertCircle className="h-12 w-12 text-accent-red" />
			<h2 className="font-heading text-2xl font-bold text-text-primary">
				Couldn&apos;t load this title
			</h2>
			<p className="max-w-md text-text-secondary">
				We had trouble fetching the details for this title. It might be a temporary issue.
			</p>
			<div className="flex gap-3">
				<Button onClick={reset} variant="secondary">
					Try again
				</Button>
				<Link href="/">
					<Button variant="ghost">Back to Home</Button>
				</Link>
			</div>
		</div>
	);
}

"use client";

import Link from "next/link";

export default function PersonError({
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
			<div className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
				Error · File
			</div>
			<h2
				className="font-serif text-3xl font-medium italic text-ink md:text-4xl"
				style={{ letterSpacing: "-0.01em" }}
			>
				The file is sealed.
			</h2>
			<p className="max-w-md font-serif text-[15px] italic leading-relaxed text-ink-dim md:text-base">
				We couldn&apos;t pull this person&apos;s record. Catalog might be briefly unreachable.
			</p>
			<div className="mt-2 flex gap-3">
				<button
					type="button"
					onClick={reset}
					className="border border-rule bg-transparent px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
				>
					Try again
				</button>
				<Link
					href="/search?type=people"
					className="border border-rule bg-transparent px-5 py-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
				>
					Browse people
				</Link>
			</div>
		</div>
	);
}

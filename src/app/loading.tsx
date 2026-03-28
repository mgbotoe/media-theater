import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
	return (
		<div className="space-y-8 pb-8">
			{/* Hero skeleton */}
			<Skeleton className="aspect-[16/7] w-full sm:aspect-[21/9]" />

			{/* Poster row skeletons */}
			<div className="mx-auto max-w-7xl space-y-8">
				{[1, 2, 3].map((row) => (
					<div key={row} className="space-y-3">
						<Skeleton className="mx-4 h-7 w-48 md:mx-0" />
						<div className="flex gap-3 px-4 md:px-0">
							{Array.from({ length: 6 }).map((_, i) => (
								<div
									key={`${row}-${i}`}
									className="w-[140px] flex-shrink-0 sm:w-[160px] md:w-[180px] lg:w-[200px]"
								>
									<Skeleton className="aspect-[2/3] w-full rounded-lg" />
									<Skeleton className="mt-2 h-4 w-3/4" />
									<Skeleton className="mt-1 h-3 w-1/2" />
								</div>
							))}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

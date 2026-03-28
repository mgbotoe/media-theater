import { Skeleton } from "@/components/ui/skeleton";

export default function TitleLoading() {
	return (
		<div>
			{/* Backdrop skeleton */}
			<Skeleton className="aspect-[16/7] w-full sm:aspect-[21/9]" />

			<div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
				{/* Ratings skeleton */}
				<div className="mb-6 flex gap-3">
					{Array.from({ length: 4 }).map((_, i) => (
						<Skeleton key={i} className="h-10 w-24 rounded-lg" />
					))}
				</div>

				{/* Overview skeleton */}
				<div className="mb-8 space-y-2">
					<Skeleton className="h-7 w-32" />
					<Skeleton className="h-4 w-full max-w-3xl" />
					<Skeleton className="h-4 w-full max-w-2xl" />
					<Skeleton className="h-4 w-2/3 max-w-xl" />
				</div>

				{/* Cast skeleton */}
				<div className="mb-8 space-y-3">
					<Skeleton className="h-7 w-16" />
					<div className="flex gap-4">
						{Array.from({ length: 8 }).map((_, i) => (
							<div key={i} className="w-[120px] flex-shrink-0">
								<Skeleton className="aspect-[2/3] w-full rounded-lg" />
								<Skeleton className="mt-1.5 h-3 w-3/4" />
								<Skeleton className="mt-1 h-3 w-1/2" />
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}

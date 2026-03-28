import { Skeleton } from "@/components/ui/skeleton";

export default function PersonLoading() {
	return (
		<div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
			<div className="mb-8 flex flex-col gap-6 md:flex-row">
				<Skeleton className="h-[300px] w-[200px] rounded-xl" />
				<div className="flex-1 space-y-3">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="h-4 w-32" />
					<Skeleton className="h-20 w-full max-w-xl" />
				</div>
			</div>
			<Skeleton className="mb-4 h-6 w-32" />
			<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
				{Array.from({ length: 12 }).map((_, i) => (
					<Skeleton key={i} className="aspect-[2/3] rounded-lg" />
				))}
			</div>
		</div>
	);
}

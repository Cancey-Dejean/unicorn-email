import { Skeleton } from '@/components/ui/skeleton';

export function ReaderSkeleton() {
	return (
		<>
			<div className="h-full overflow-hidden" aria-hidden="true">
				<Skeleton className="h-72 w-full rounded-none" />
				<div className="grid gap-4 p-8 sm:grid-cols-3">
					{[0, 1, 2].map((index) => (
						<div key={index} className="space-y-3">
							<Skeleton className="aspect-square w-full rounded-xl" />
							<Skeleton className="h-4 w-2/3" />
							<Skeleton className="h-4 w-1/3" />
						</div>
					))}
				</div>
			</div>
			<output className="sr-only">Loading promotion…</output>
		</>
	);
}

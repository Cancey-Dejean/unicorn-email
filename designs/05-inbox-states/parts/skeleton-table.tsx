// Loading placeholder shaped like the chosen inbox table (02).
import { Skeleton } from '@/components/ui/skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'];

export function SkeletonTable({ rows = 8 }: { rows?: number }) {
	return (
		<div aria-busy="true">
			<output className="sr-only">Loading your inbox…</output>
			<Table aria-hidden="true">
				<TableHeader>
					<TableRow>
						<TableHead className="w-10 ps-4">
							<Skeleton className="size-4" />
						</TableHead>
						<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
						<TableHead>Promotion</TableHead>
						<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{Array.from({ length: rows }, (_, index) => (
						<TableRow key={index} className="hover:bg-transparent">
							<TableCell className="ps-4">
								<Skeleton className="size-4" />
							</TableCell>
							<TableCell className="hidden md:table-cell">
								<span className="flex items-center gap-2">
									<Skeleton className="size-6 rounded-full" />
									<Skeleton className="h-4 w-28" />
								</span>
							</TableCell>
							<TableCell>
								<Skeleton className={cn('h-4', widths[index % widths.length])} />
							</TableCell>
							<TableCell className="hidden pe-4 md:table-cell">
								<Skeleton className="ms-auto h-4 w-14" />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

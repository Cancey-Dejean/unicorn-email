// The chosen reader's top bar (03), reduced to what is known before a promotion has loaded.
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

export function ReaderChrome({
	loading = false,
	controls,
	children
}: {
	loading?: boolean;
	controls?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
				<Button variant="ghost" size="sm">
					<ArrowLeftIcon />
					<span className="sr-only sm:not-sr-only">Back to Inbox</span>
				</Button>
				<Separator orientation="vertical" className="mx-1 hidden sm:block data-vertical:h-5" />
				{loading ? (
					<>
						<Skeleton className="size-7 rounded-full" />
						<div className="space-y-1.5">
							<Skeleton className="h-3.5 w-20 sm:w-56" />
							<Skeleton className="h-3 w-14 sm:w-32" />
						</div>
					</>
				) : (
					<p className="text-sm text-muted-foreground">Promotion</p>
				)}
				<div className="ms-auto min-w-0">{controls}</div>
			</header>
			<main className="min-h-0 flex-1" aria-busy={loading}>
				{children}
			</main>
		</div>
	);
}

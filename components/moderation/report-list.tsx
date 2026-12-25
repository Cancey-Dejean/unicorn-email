'use client';

// The Moderator inbox's layout, from the chosen design (38): All, Open and Closed over a list on
// the left, and the chosen item beside it. Below md the list and the item take turns.
import { ArrowLeftIcon, CheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export type Show = 'all' | 'open' | 'closed';

const nothing: Record<Show, string> = {
	all: 'No reports yet.',
	open: 'Nothing waiting.',
	closed: 'Nothing closed yet.'
};

export function ReportList({
	show,
	onShow,
	waiting,
	empty,
	rows,
	reading,
	onBack,
	children
}: {
	show: Show;
	onShow: (show: Show) => void;
	/** How many are open. Undefined while loading. */
	waiting: number | undefined;
	empty: boolean;
	/** The list's `<li>`s. */
	rows: React.ReactNode;
	/** On phones, the chosen item is in place of the list. */
	reading: boolean;
	onBack: () => void;
	/** The chosen item. */
	children: React.ReactNode;
}) {
	return (
		<div className="flex min-h-0 flex-1">
			<nav
				aria-label="Reports"
				className={cn(
					'w-full shrink-0 overflow-y-auto p-2 md:w-80 md:border-e',
					reading && 'max-md:hidden'
				)}
			>
				<Tabs value={show} onValueChange={(value) => onShow(value as Show)} className="mb-2">
					<TabsList aria-label="Show" className="w-full">
						<TabsTrigger value="all">All</TabsTrigger>
						<TabsTrigger value="open">
							Open <span className="text-muted-foreground tabular-nums">{waiting}</span>
						</TabsTrigger>
						<TabsTrigger value="closed">Closed</TabsTrigger>
					</TabsList>
				</Tabs>
				{waiting === undefined ? (
					<div className="grid gap-2" aria-busy="true">
						<output className="sr-only">Loading reports…</output>
						<Skeleton className="h-16" />
						<Skeleton className="h-16" />
						<Skeleton className="h-16" />
					</div>
				) : empty ? (
					<p className="p-2 text-sm text-muted-foreground">{nothing[show]}</p>
				) : (
					<ul className="grid grid-cols-1 gap-1">{rows}</ul>
				)}
			</nav>
			<section
				aria-label="Report"
				className={cn('min-w-0 flex-1 overflow-y-auto', !reading && 'max-md:hidden')}
			>
				<div className="mx-auto grid max-w-2xl grid-cols-1 gap-6 p-4 md:p-8">
					<Button
						variant="ghost"
						size="sm"
						className="justify-self-start md:hidden"
						onClick={onBack}
					>
						<ArrowLeftIcon className="rtl:rotate-180" />
						Reports
					</Button>
					{waiting === undefined ? null : children}
				</div>
			</section>
		</div>
	);
}

export function ReportRow({
	current,
	onClick,
	children
}: {
	current: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<li>
			<button
				type="button"
				aria-current={current ? 'true' : undefined}
				onClick={onClick}
				className="grid w-full grid-cols-1 justify-items-start gap-1 rounded-md p-2 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:aria-[current=true]:bg-accent"
			>
				{children}
			</button>
		</li>
	);
}

export function Quote({ children }: { children: React.ReactNode }) {
	return (
		<blockquote className="rounded-lg bg-muted px-3 py-2 text-sm wrap-anywhere whitespace-pre-line">
			{children}
		</blockquote>
	);
}

export function AllClear({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid place-content-center justify-items-center gap-2 p-8 text-center">
			<CheckIcon className="size-6 text-muted-foreground" />
			<p className="font-medium">Nothing waiting</p>
			<p className="max-w-xs text-sm text-muted-foreground">{children}</p>
		</div>
	);
}

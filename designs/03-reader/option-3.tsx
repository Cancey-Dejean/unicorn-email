'use client';

// 03 Reader · Option 3: Stage with a side rail
//
// Mobbin references (researched through the Mobbin MCP):
// - Mistral AI (web) — https://mobbin.com/screens/bcb01f7b-a499-4958-8b20-db03ff2062c1
//   Taken: the document as a centred page on a quiet canvas, close and title at the top left,
//   a vertical rail of tools at the right edge.
// - Matter (web) — https://mobbin.com/screens/93dc0dbd-a31c-4720-ae35-43112a852628
//   Taken: icon-only actions stacked in the margin beside the reading column.
import { BadgeCheckIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useReaderNav } from './parts/reader-nav';

export default function StageReader() {
	const nav = useReaderNav();
	const { delivery } = nav;

	return (
		<div className="flex h-svh flex-col bg-muted">
			<header className="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-4">
				<Button
					variant="ghost"
					size="icon"
					nativeButton={false}
					render={<Link href={nav.inboxHref} aria-label="Back to Inbox" />}
				>
					<XIcon />
				</Button>
				<div className="min-w-0">
					<h1 className="truncate text-sm font-medium">{delivery.title}</h1>
					<p className="flex items-center gap-1 text-xs text-muted-foreground">
						<span className="truncate">{delivery.publisher}</span>
						{delivery.promotion.publisher.verified ? (
							<BadgeCheckIcon
								className="size-3 shrink-0 text-emerald-700 dark:text-emerald-400"
								aria-label="Verified"
							/>
						) : null}
						<span className="shrink-0">· {delivery.date}</span>
					</p>
				</div>
				<span className="ms-auto hidden text-xs text-muted-foreground tabular-nums sm:inline">
					{nav.index + 1} of {nav.total}
				</span>
			</header>

			<div className="flex min-h-0 flex-1 gap-3 px-0 sm:px-4 sm:pb-4">
				<main className="mx-auto h-full w-full max-w-4xl overflow-hidden bg-background sm:rounded-xl sm:border sm:shadow-sm">
					<PromotionFrame
						key={delivery.promotion.slug}
						promotion={delivery.promotion}
						title={nav.frameTitle}
					/>
				</main>

				{/* Tablet and up: actions stack in a rail beside the page. */}
				<aside
					aria-label="Promotion actions"
					className="hidden h-fit flex-col items-center gap-1 self-center rounded-xl border bg-background p-1 shadow-sm sm:flex"
				>
					{nav.actions.map((action) => (
						<Button
							key={action.label}
							variant="ghost"
							size="icon"
							aria-label={action.label}
							title={action.label}
							aria-pressed={action.active}
							onClick={action.run}
						>
							<action.icon className={cn(action.active && 'fill-amber-500 text-amber-500')} />
						</Button>
					))}
					<Separator className="my-1" />
					<Button
						variant="ghost"
						size="icon"
						aria-label="Previous promotion"
						title="Previous"
						disabled={!nav.hasPrevious}
						onClick={() => nav.step(-1)}
					>
						<ChevronUpIcon />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						aria-label="Next promotion"
						title="Next"
						disabled={!nav.hasNext}
						onClick={() => nav.step(1)}
					>
						<ChevronDownIcon />
					</Button>
				</aside>
			</div>

			{/* Phones: the rail becomes a bar along the bottom. */}
			<footer className="flex shrink-0 items-center justify-around border-t bg-background p-1 sm:hidden">
				{nav.actions.map((action) => (
					<Button
						key={action.label}
						variant="ghost"
						size="icon"
						aria-label={action.label}
						aria-pressed={action.active}
						onClick={action.run}
					>
						<action.icon
							className={cn('size-5', action.active && 'fill-amber-500 text-amber-500')}
						/>
					</Button>
				))}
				<Button
					variant="ghost"
					size="icon"
					aria-label="Previous promotion"
					disabled={!nav.hasPrevious}
					onClick={() => nav.step(-1)}
				>
					<ChevronUpIcon className="size-5" />
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Next promotion"
					disabled={!nav.hasNext}
					onClick={() => nav.step(1)}
				>
					<ChevronDownIcon className="size-5" />
				</Button>
			</footer>
		</div>
	);
}

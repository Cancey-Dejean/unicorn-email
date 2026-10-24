'use client';

// 03 Reader · Option 1: Top bar reader
//
// Mobbin references (researched through the Mobbin MCP):
// - Substack (web) — https://mobbin.com/screens/748e369a-1f0e-444f-a010-dd66dafd23bb
//   Taken: a slim bar above the content with the way out on the left, the publication in the
//   middle, actions on the right and previous / next arrows.
// - Microsoft Outlook (iOS) — https://mobbin.com/screens/3502aa8b-f0ab-4d42-806a-b4aa94adfee7
//   Taken: on phones, back stays at the top and message actions move to a bar at the bottom.
import { ArrowLeftIcon, BadgeCheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import Link from 'next/link';
import { PromotionFrame } from '@/components/promotion-frame';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useReaderNav } from './parts/reader-nav';

export default function TopBarReader() {
	const nav = useReaderNav();
	const { delivery } = nav;

	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
				<Button
					variant="ghost"
					size="sm"
					nativeButton={false}
					render={<Link href={nav.inboxHref} />}
				>
					<ArrowLeftIcon />
					<span className="sr-only sm:not-sr-only">Back to Inbox</span>
				</Button>
				<Separator orientation="vertical" className="mx-1 hidden sm:block data-vertical:h-5" />
				<Avatar className="size-7">
					<AvatarFallback className={cn(delivery.art, 'text-[10px] font-semibold text-stone-900')}>
						{delivery.initials}
					</AvatarFallback>
				</Avatar>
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

				<div className="ms-auto hidden items-center gap-1 sm:flex">
					{nav.actions.map((action) => (
						<Button
							key={action.label}
							variant="ghost"
							size="sm"
							aria-pressed={action.active}
							onClick={action.run}
						>
							<action.icon className={cn(action.active && 'fill-amber-500 text-amber-500')} />
							<span className="hidden lg:inline">{action.label}</span>
							<span className="sr-only lg:hidden">{action.label}</span>
						</Button>
					))}
					<Separator orientation="vertical" className="mx-1 data-vertical:h-5" />
					<span className="text-xs text-muted-foreground tabular-nums">
						{nav.index + 1} of {nav.total}
					</span>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Previous promotion"
						disabled={!nav.hasPrevious}
						onClick={() => nav.step(-1)}
					>
						<ChevronUpIcon />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Next promotion"
						disabled={!nav.hasNext}
						onClick={() => nav.step(1)}
					>
						<ChevronDownIcon />
					</Button>
				</div>
			</header>

			<main className="min-h-0 flex-1">
				<PromotionFrame
					key={delivery.promotion.slug}
					promotion={delivery.promotion}
					title={nav.frameTitle}
				/>
			</main>

			{/* Phones: actions move to the bottom, within thumb reach. */}
			<footer className="flex shrink-0 items-center justify-around border-t p-1 sm:hidden">
				{nav.actions.map((action) => (
					<Button
						key={action.label}
						variant="ghost"
						className="h-auto flex-col gap-0.5 px-3 py-1.5 text-[11px]"
						aria-pressed={action.active}
						onClick={action.run}
					>
						<action.icon
							className={cn('size-5', action.active && 'fill-amber-500 text-amber-500')}
						/>
						{action.label}
					</Button>
				))}
				<Button
					variant="ghost"
					className="h-auto flex-col gap-0.5 px-3 py-1.5 text-[11px]"
					disabled={!nav.hasNext}
					onClick={() => nav.step(1)}
				>
					<ChevronDownIcon className="size-5" />
					Next
				</Button>
			</footer>
		</div>
	);
}

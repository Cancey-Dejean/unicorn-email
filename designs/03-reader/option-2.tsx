'use client';

// 03 Reader · Option 2: Edge to edge with floating controls
//
// Mobbin references (researched through the Mobbin MCP):
// - Obvious (web) — https://mobbin.com/screens/96f27d01-4ea9-47f4-bc24-559c3ae4e4da
//   Taken: content fills the screen; a small floating pill at the bottom holds previous, position,
//   next and Exit.
// - Notion Mail (iOS) — https://mobbin.com/screens/59484aa7-87e2-4e90-bf30-306960344463
//   Taken: circular floating back button over the message, action pills floating at the bottom.
// - Apple Mail (iOS) — https://mobbin.com/screens/523cc9d8-8627-4ca4-9fc0-8010e11dbfd1
//   Taken: floating previous / next pair.
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useReaderNav } from './parts/reader-nav';

const pill = 'rounded-full border bg-background/90 shadow-lg backdrop-blur';

export default function EdgeToEdgeReader() {
	const nav = useReaderNav();
	const { delivery } = nav;

	return (
		<div className="relative h-svh bg-background">
			<h1 className="sr-only">
				{delivery.title}, from {delivery.publisher}
			</h1>

			{/* The promotion owns the whole screen; every control floats above it. */}
			<PromotionFrame
				key={delivery.promotion.slug}
				promotion={delivery.promotion}
				title={nav.frameTitle}
			/>

			<Button
				variant="outline"
				nativeButton={false}
				render={<Link href={nav.inboxHref} />}
				className={cn(pill, 'absolute start-3 top-3 h-10 px-0 max-sm:w-10 sm:px-4')}
			>
				<ArrowLeftIcon />
				<span className="sr-only sm:not-sr-only">Back to Inbox</span>
			</Button>

			<div className={cn(pill, 'absolute end-3 top-3 hidden items-center p-1 sm:flex')}>
				{nav.actions.map((action) => (
					<Button
						key={action.label}
						variant="ghost"
						size="sm"
						className="rounded-full"
						aria-pressed={action.active}
						onClick={action.run}
					>
						<action.icon className={cn(action.active && 'fill-amber-500 text-amber-500')} />
						{action.label}
					</Button>
				))}
			</div>

			<div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 sm:justify-center">
				{/* Phones: actions sit in a pill at the bottom left, paging at the bottom right. */}
				<div className={cn(pill, 'flex items-center p-1 sm:hidden')}>
					{nav.actions.map((action) => (
						<Button
							key={action.label}
							variant="ghost"
							size="icon"
							className="rounded-full"
							aria-label={action.label}
							aria-pressed={action.active}
							onClick={action.run}
						>
							<action.icon className={cn(action.active && 'fill-amber-500 text-amber-500')} />
						</Button>
					))}
				</div>
				<div className={cn(pill, 'flex items-center p-1')}>
					<Button
						variant="ghost"
						size="icon"
						className="rounded-full"
						aria-label="Previous promotion"
						disabled={!nav.hasPrevious}
						onClick={() => nav.step(-1)}
					>
						<ChevronLeftIcon />
					</Button>
					<span className="px-2 text-xs text-muted-foreground tabular-nums">
						{nav.index + 1} / {nav.total}
					</span>
					<Button
						variant="ghost"
						size="icon"
						className="rounded-full"
						aria-label="Next promotion"
						disabled={!nav.hasNext}
						onClick={() => nav.step(1)}
					>
						<ChevronRightIcon />
					</Button>
				</div>
			</div>
		</div>
	);
}

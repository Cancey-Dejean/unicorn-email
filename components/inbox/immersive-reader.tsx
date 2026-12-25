'use client';

// The immersive reader from the chosen design (03, top bar reader), at
// `/inbox/[deliveryId]/expand`: a slim bar with Back to Inbox, the publisher, actions and
// paging, and the promotion filling the rest. On phones the actions move to a bottom bar, and
// this is where a tap on a row goes. It renders the same delivery as the reading pane, through
// `useDelivery` and `PromotionView`.
import { useQuery } from 'convex/react';
import { ArrowLeftIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PromotionView } from '@/components/promotion-view';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { VerifiedMark } from '@/components/verified-mark';
import { api } from '@/convex/_generated/api';
import {
	expandHref,
	filtersOf,
	frameTitle,
	inboxHref,
	receivedAndUpdated,
	viewFrom
} from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { EraseDialog } from './erase-dialog';
import { PublisherAvatar } from './publisher-avatar';
import { ReportDialog } from './report-dialog';
import { TestBadge } from './test-badge';
import { ReaderSkeleton, readerRemoved, readerUnavailable, StateMessage } from './states';
import { useDelivery } from './use-delivery';

/** An icon button in the top bar, named by its tooltip on hover or keyboard focus. */
function IconAction({ label, ...props }: { label: string } & React.ComponentProps<typeof Button>) {
	return (
		<Tooltip>
			<TooltipTrigger
				render={
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={label}
						focusableWhenDisabled
						className="aria-disabled:opacity-50"
						{...props}
					/>
				}
			/>
			<TooltipContent side="bottom">{label}</TooltipContent>
		</Tooltip>
	);
}

/** Back to Inbox, with the folder and filters the reader was opened from. */
function BackToInbox() {
	const view = viewFrom(useSearchParams());
	return (
		<Button variant="ghost" size="sm" nativeButton={false} render={<Link href={inboxHref(view)} />}>
			<ArrowLeftIcon />
			<span className="sr-only sm:not-sr-only">Back to Inbox</span>
		</Button>
	);
}

/** The top bar reduced to what is known before a promotion has loaded, around a state. */
export function ReaderChrome({
	loading = false,
	children
}: {
	loading?: boolean;
	children: React.ReactNode;
}) {
	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
				<BackToInbox />
				<Separator
					orientation="vertical"
					className="mx-1 hidden sm:block data-vertical:h-5 data-vertical:self-center"
				/>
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
			</header>
			<main className="min-h-0 flex-1" aria-busy={loading}>
				{children}
			</main>
		</div>
	);
}

export function ImmersiveReader() {
	const { deliveryId } = useParams<{ deliveryId: string }>();
	const view = viewFrom(useSearchParams());
	const router = useRouter();
	const {
		reader,
		removed,
		frame,
		interactive,
		onEngagement,
		actions,
		reporting,
		closeReport,
		erasing,
		closeErase,
		onErased
	} = useDelivery(deliveryId, { fullScreen: true });
	// Paging follows the folder and filters; search results are ranked, not dated, so
	// a reader opened from a search has no previous / next.
	const place = useQuery(api.inbox.neighbors, view.q ? 'skip' : { deliveryId, ...filtersOf(view) });

	if (reader === undefined) {
		return (
			<ReaderChrome loading>
				<ReaderSkeleton />
			</ReaderChrome>
		);
	}
	if (reader === null) {
		return (
			<ReaderChrome>
				<StateMessage words={removed ? readerRemoved : readerUnavailable} error>
					<Button nativeButton={false} render={<Link href={inboxHref(view)} />}>
						Back to Inbox
					</Button>
				</StateMessage>
			</ReaderChrome>
		);
	}

	const { delivery } = reader;
	const go = (id: string | null | undefined) => id && router.push(expandHref(id, view));

	return (
		<div className="flex h-svh flex-col bg-background">
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
				<BackToInbox />
				<Separator
					orientation="vertical"
					className="mx-1 hidden sm:block data-vertical:h-5 data-vertical:self-center"
				/>
				<PublisherAvatar name={delivery.publisherName} className="size-7" />
				<div className="min-w-0">
					<h1 className="truncate text-sm font-medium">
						{delivery.test ? <TestBadge className="me-1.5" /> : null}
						{delivery.title}
					</h1>
					<p className="flex items-center gap-1 text-xs text-muted-foreground">
						<span className="truncate">{delivery.publisherName}</span>
						{delivery.publisherVerified ? <VerifiedMark className="size-3.5" label /> : null}
						<span className="shrink-0">
							· {receivedAndUpdated(delivery.receivedAt, reader.updatedAt)}
						</span>
					</p>
				</div>

				<div className="ms-auto hidden items-center gap-1 sm:flex">
					<TooltipProvider delay={300}>
						{actions.map((action) => (
							<IconAction
								key={action.id}
								label={action.label}
								aria-pressed={action.pressed}
								disabled={action.disabled}
								onClick={action.run}
							>
								<action.icon className={cn(action.pressed && 'fill-amber-500 text-amber-500')} />
							</IconAction>
						))}
						{place ? (
							<>
								<Separator
									orientation="vertical"
									className="mx-1 data-vertical:h-5 data-vertical:self-center"
								/>
								{/* Unknown deep in a very large folder (issue 80): previous and next still work. */}
								{place.position !== null && place.total !== null ? (
									<span className="text-xs text-muted-foreground tabular-nums">
										{place.position} of {place.total}
									</span>
								) : null}
								<IconAction
									label="Previous promotion"
									disabled={!place.previousId}
									onClick={() => go(place.previousId)}
								>
									<ChevronUpIcon />
								</IconAction>
								<IconAction
									label="Next promotion"
									disabled={!place.nextId}
									onClick={() => go(place.nextId)}
								>
									<ChevronDownIcon />
								</IconAction>
							</>
						) : null}
					</TooltipProvider>
				</div>
			</header>

			<main className="min-h-0 flex-1">
				<PromotionView
					key={`${delivery._id}:${reader.revisionNumber}`}
					promotion={reader}
					title={frameTitle(delivery)}
					frame={frame}
					interactive={interactive}
					onEngagement={onEngagement}
				/>
			</main>

			{/* Phones: actions move to the bottom, within thumb reach. */}
			<footer className="flex shrink-0 items-center justify-around border-t p-1 sm:hidden">
				{actions.map((action) => (
					<Button
						key={action.id}
						variant="ghost"
						className="h-auto flex-col gap-0.5 px-2 py-1.5 text-[11px] aria-disabled:opacity-50"
						aria-pressed={action.pressed}
						disabled={action.disabled}
						focusableWhenDisabled
						onClick={action.run}
					>
						<action.icon
							className={cn('size-5', action.pressed && 'fill-amber-500 text-amber-500')}
						/>
						{action.label}
					</Button>
				))}
				{place ? (
					<Button
						variant="ghost"
						className="h-auto flex-col gap-0.5 px-2 py-1.5 text-[11px]"
						disabled={!place.nextId}
						onClick={() => go(place.nextId)}
					>
						<ChevronDownIcon className="size-5" />
						Next
					</Button>
				) : null}
			</footer>
			<ReportDialog
				open={reporting}
				deliveryId={delivery._id}
				publisher={delivery.publisherName}
				onClose={closeReport}
			/>
			<EraseDialog
				promotions={erasing}
				onClose={closeErase}
				onErased={() => {
					onErased();
					router.push(inboxHref(view));
				}}
			/>
		</div>
	);
}

'use client';

// The reading pane from the chosen inbox design (02): the promotion in a side sheet over the
// list, at `/inbox/[deliveryId]`. Expand opens the same delivery full screen
// (`ImmersiveReader`); both render it through `useDelivery` and `PromotionView`.
import { Maximize2Icon } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PromotionView } from '@/components/promotion-view';
import { Button } from '@/components/ui/button';
import { VerifiedMark } from '@/components/verified-mark';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { expandHref, frameTitle, inboxHref, receivedAndUpdated, viewFrom } from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { EraseDialog } from './erase-dialog';
import { PublisherAvatar } from './publisher-avatar';
import { ReportDialog } from './report-dialog';
import { TestBadge } from './test-badge';
import { ReaderSkeleton, readerRemoved, readerUnavailable, StateMessage } from './states';
import { useDelivery } from './use-delivery';

/**
 * The sheet itself, open for as long as its route is. Closing it goes back to the list with
 * the same folder and filters; the list never unmounted, so its scroll position is kept and
 * focus returns to the row that opened it.
 */
export function PaneSheet({ title, children }: { title: string; children: React.ReactNode }) {
	const router = useRouter();
	const view = viewFrom(useSearchParams());
	return (
		<Sheet open onOpenChange={(open) => !open && router.push(inboxHref(view), { scroll: false })}>
			<SheetContent
				side="right"
				className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
			>
				<SheetHeader className="sr-only">
					<SheetTitle>{title}</SheetTitle>
					<SheetDescription>Promotion</SheetDescription>
				</SheetHeader>
				{/* Starts below the sheet's close button (top-4, size-8), so the two never overlap. */}
				<div className="flex h-full flex-col pt-14">{children}</div>
			</SheetContent>
		</Sheet>
	);
}

export function ReadingPane() {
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
	} = useDelivery(deliveryId);

	if (reader === undefined) {
		return (
			<PaneSheet title="Loading promotion">
				<div className="min-h-0 flex-1" aria-busy="true">
					<ReaderSkeleton />
				</div>
			</PaneSheet>
		);
	}
	if (reader === null) {
		return (
			<PaneSheet title={readerUnavailable.title}>
				<StateMessage words={removed ? readerRemoved : readerUnavailable} error>
					<Button nativeButton={false} render={<Link href={inboxHref(view)} scroll={false} />}>
						Back to Inbox
					</Button>
				</StateMessage>
			</PaneSheet>
		);
	}

	const { delivery } = reader;
	return (
		<PaneSheet title={delivery.title}>
			<section aria-label="Reading pane" className="flex h-full flex-col">
				<div className="flex items-center gap-1 border-b px-3 py-2">
					{actions.map((action) => (
						<Button
							key={action.id}
							variant="ghost"
							size="sm"
							aria-pressed={action.pressed}
							disabled={action.disabled}
							focusableWhenDisabled
							className="aria-disabled:opacity-50"
							onClick={action.run}
						>
							<action.icon className={cn(action.pressed && 'fill-amber-500 text-amber-500')} />
							<span className="sr-only sm:not-sr-only">{action.label}</span>
						</Button>
					))}
					<Button
						size="sm"
						className="ms-auto"
						nativeButton={false}
						render={<Link href={expandHref(delivery._id, view)} />}
					>
						<Maximize2Icon /> Expand
					</Button>
				</div>

				<header className="border-b px-5 py-4">
					<h2 className="text-lg font-semibold">
						{delivery.test ? <TestBadge className="me-2" /> : null}
						{delivery.title}
					</h2>
					<div className="mt-2 flex items-center gap-2 text-sm">
						<PublisherAvatar name={delivery.publisherName} className="size-6" showName />
						{delivery.publisherVerified ? <VerifiedMark label /> : null}
						<span className="ms-auto text-xs text-muted-foreground">
							{receivedAndUpdated(delivery.receivedAt, reader.updatedAt)}
						</span>
					</div>
				</header>

				<div className="min-h-0 flex-1 bg-muted p-4">
					<div className="h-full overflow-hidden rounded-lg border shadow-xs">
						<PromotionView
							key={`${delivery._id}:${reader.revisionNumber}`}
							promotion={reader}
							title={frameTitle(delivery)}
							frame={frame}
							interactive={interactive}
							onEngagement={onEngagement}
						/>
					</div>
				</div>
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
						router.push(inboxHref(view), { scroll: false });
					}}
				/>
			</section>
		</PaneSheet>
	);
}

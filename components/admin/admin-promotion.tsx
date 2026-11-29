'use client';

// A promotion in the admin, from the chosen design (09): its one action, Take down or Restore,
// and the side sheet that shows it through PromotionView, exactly as subscribers see it, so a
// takedown is decided on the real thing.
import { useQuery } from 'convex/react';
import { useState } from 'react';
import { PromotionView } from '@/components/promotion-view';
import { frameSource, useLinkWindow } from '@/components/use-content-link';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Doc, Id } from '@/convex/_generated/dataModel';
import { formatReports } from '@/lib/admin';
import { formatReceived } from '@/lib/inbox';
import { AdminBadge } from './admin-badge';
import { ReasonDialog, type Confirmation } from './reason-dialog';
import { useReverifiedMutation } from '@/components/admin/use-reverified-mutation';

/** What taking down does, spelled out in the confirmation. */
export const takeDownConsequences = [
	'It disappears from every inbox straight away.',
	'Readers who open it see that it was removed.',
	'The record is kept, and you can restore it later.'
];

/**
 * Take down asks for a reason; Restore happens at once. It is one button whose label changes, so
 * keyboard focus stays on it after the action.
 */
export function PromotionAction({
	promotion,
	publisher
}: {
	promotion: { _id: Id<'promotions'>; title: string; status: Doc<'promotions'>['status'] };
	publisher: string;
}) {
	const takeDown = useReverifiedMutation(api.admin.takeDown);
	const restore = useReverifiedMutation(api.admin.restore);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
	const promotionId = promotion._id;

	const runRestore = async () => {
		setBusy(true);
		setFailed(false);
		try {
			await restore({ promotionId });
		} catch {
			setFailed(true);
		} finally {
			setBusy(false);
		}
	};

	const label = promotion.status === 'active' ? 'Take down' : 'Restore';
	return (
		<>
			<div className="flex shrink-0 flex-col items-end gap-1">
				<Button
					variant="outline"
					size="sm"
					disabled={busy}
					focusableWhenDisabled
					aria-label={`${label} ${promotion.title}`}
					onClick={() =>
						promotion.status === 'active'
							? setConfirmation({
									key: `take-down-${promotionId}`,
									title: `Take down “${promotion.title}”?`,
									description: `From ${publisher}. This is what happens:`,
									consequences: takeDownConsequences,
									confirmLabel: 'Take down',
									confirm: (reason, note) => takeDown({ promotionId, reason, note })
								})
							: runRestore()
					}
				>
					{label}
				</Button>
				{failed ? (
					<p role="alert" className="text-xs text-destructive">
						That didn’t go through. Try again.
					</p>
				) : null}
			</div>
			<ReasonDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
		</>
	);
}

export function PromotionSheet({
	promotionId,
	onClose
}: {
	promotionId: Id<'promotions'> | null;
	onClose: () => void;
}) {
	const promotion = useQuery(api.admin.promotion, promotionId ? { promotionId } : 'skip');
	const linkWindow = useLinkWindow(promotionId ?? '');
	const link = useQuery(
		api.admin.contentLink,
		promotionId ? { promotionId, window: linkWindow } : 'skip'
	);
	const interactive = useQuery(
		api.admin.interactiveLink,
		promotionId ? { promotionId, window: linkWindow } : 'skip'
	);
	return (
		<Sheet open={promotionId !== null} onOpenChange={(open) => !open && onClose()}>
			<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
				{promotion ? (
					<>
						<SheetHeader className="pe-12">
							<SheetTitle className="truncate">{promotion.title}</SheetTitle>
							<SheetDescription>
								{promotion.publisher} · {formatReceived(promotion.publishedAt)} ·{' '}
								{promotion.delivered.toLocaleString('en-US')} delivered
							</SheetDescription>
							<div className="flex flex-wrap items-center gap-2 pt-2 text-sm">
								<AdminBadge status={promotion.status} />
								<span className="text-muted-foreground">
									{promotion.statusReason ??
										(promotion.reports ? formatReports(promotion.reports) : 'No reports')}
								</span>
								<span className="ms-auto">
									<PromotionAction promotion={promotion} publisher={promotion.publisher} />
								</span>
							</div>
						</SheetHeader>
						<div className="min-h-0 flex-1 border-t">
							<PromotionView
								key={promotion._id}
								promotion={promotion}
								frame={frameSource(link)}
								interactive={interactive}
								title={`Promotion from ${promotion.publisher}: ${promotion.title}`}
							/>
						</div>
					</>
				) : (
					<>
						<SheetHeader className="sr-only">
							<SheetTitle>Loading promotion</SheetTitle>
							<SheetDescription>Promotion</SheetDescription>
						</SheetHeader>
						<div className="grid gap-3 p-6" aria-busy="true">
							<output className="sr-only">Loading promotion…</output>
							<Skeleton className="h-6 w-2/3" />
							<Skeleton className="h-64 w-full" />
						</div>
					</>
				)}
			</SheetContent>
		</Sheet>
	);
}

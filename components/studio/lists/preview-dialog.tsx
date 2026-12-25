'use client';

// A promotion as subscribers see it, or its draft as last saved, for Promotions and the Publish
// panel.
import { useQuery } from 'convex/react';
import { PromotionFrame } from '@/components/promotion-frame';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { StudioPromotion } from '@/lib/studio';

export function PreviewDialog({
	promotion,
	onClose
}: {
	promotion: Pick<StudioPromotion, '_id' | 'title' | 'status' | 'preview'>;
	onClose: () => void;
}) {
	const sent = promotion.status === 'published' || promotion.status === 'removed';
	const published = useQuery(api.studio.published, sent ? { promotionId: promotion._id } : 'skip');
	const source = sent ? published : promotion.preview;
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="grid h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>{promotion.title}</DialogTitle>
					<DialogDescription>
						{promotion.status === 'removed'
							? 'Taken down by Unicorn Email’s admins. Subscribers can no longer read it.'
							: promotion.status === 'published'
								? 'The published version, as subscribers see it.'
								: 'The draft as last saved.'}
					</DialogDescription>
				</DialogHeader>
				<div className="min-h-0 overflow-hidden rounded-lg border">
					{source ? (
						<PromotionFrame promotion={source} title={`Preview of ${promotion.title}`} />
					) : (
						<Skeleton className="size-full rounded-none" />
					)}
				</div>
				<DialogFooter showCloseButton />
			</DialogContent>
		</Dialog>
	);
}

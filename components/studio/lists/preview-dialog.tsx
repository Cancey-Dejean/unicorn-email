'use client';

// A promotion as subscribers see it, or its draft as last saved, for Promotions and the Publish
// panel: with its components running when it is interactive, as readers get it.
import { useQuery } from 'convex/react';
import { useState } from 'react';
import { PromotionView } from '@/components/promotion-view';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useLinkWindow } from '@/components/use-content-link';
import { api } from '@/convex/_generated/api';
import { previewWindowNow } from '@/convex/lib/contentLinkWindow';
import type { StudioPromotion } from '@/lib/studio';

export function PreviewDialog({
	promotion,
	onClose
}: {
	promotion: Pick<StudioPromotion, '_id' | 'title' | 'status' | 'preview' | 'draftId'>;
	onClose: () => void;
}) {
	const sent = promotion.status === 'published' || promotion.status === 'removed';
	const published = useQuery(api.studio.published, sent ? { promotionId: promotion._id } : 'skip');
	const source = sent ? published : promotion.preview;
	const linkWindow = useLinkWindow(promotion._id);
	const link = useQuery(
		api.studio.interactiveLink,
		sent ? { promotionId: promotion._id, window: linkWindow } : 'skip'
	);
	// A draft with component slots: its preview, as the editor last made it.
	const [draftWindow] = useState(previewWindowNow);
	const slots = !sent && promotion.preview?.html.includes('<unicorn-slot');
	const draftLink = useQuery(
		api.templates.interactivePreviewLink,
		slots && promotion.draftId ? { templateId: promotion.draftId, window: draftWindow } : 'skip'
	);
	const draft = !slots ? null : draftLink && !('url' in draftLink) ? null : draftLink;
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
						<PromotionView
							promotion={source}
							title={`Preview of ${promotion.title}`}
							frame={{ src: null }}
							interactive={sent ? link : draft}
						/>
					) : (
						<Skeleton className="size-full rounded-none" />
					)}
				</div>
				<DialogFooter showCloseButton />
			</DialogContent>
		</Dialog>
	);
}

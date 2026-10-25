'use client';

// A promotion's one primary action, and its "…" menu (06). Until publishing arrives (Phase 5),
// a draft is edited and a published promotion previewed; Reschedule, Pause, View results,
// Resume and Fix and retry join with their statuses.
import { useQuery } from 'convex/react';
import { EllipsisIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { editorHref, type StudioPromotion } from '@/lib/studio';

function PreviewDialog({
	promotion,
	onClose
}: {
	promotion: StudioPromotion;
	onClose: () => void;
}) {
	const published = useQuery(
		api.studio.published,
		promotion.status === 'published' ? { promotionId: promotion._id } : 'skip'
	);
	const source = promotion.status === 'published' ? published : promotion.preview;
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="grid h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle>{promotion.title}</DialogTitle>
					<DialogDescription>
						{promotion.status === 'published'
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

/** The row's button: Edit for a draft, Preview once published. */
export function PrimaryAction({
	promotion,
	onPreview
}: {
	promotion: StudioPromotion;
	onPreview: () => void;
}) {
	if (promotion.status === 'draft' && promotion.draftId) {
		return (
			<Link
				href={editorHref(promotion.draftId)}
				aria-label={`Edit ${promotion.title}`}
				className={buttonVariants({ variant: 'outline', size: 'sm' })}
			>
				Edit
			</Link>
		);
	}
	return (
		<Button
			variant="outline"
			size="sm"
			onClick={onPreview}
			aria-label={`Preview ${promotion.title}`}
		>
			Preview
		</Button>
	);
}

/** The primary action and the "…" menu, with the preview they can open. */
export function PromotionActions({
	promotion,
	primary = true
}: {
	promotion: StudioPromotion;
	/** Whether to show the primary action as a button beside the menu. */
	primary?: boolean;
}) {
	const [previewing, setPreviewing] = useState(false);
	return (
		<div className="flex shrink-0 items-center gap-1">
			{primary ? (
				<PrimaryAction promotion={promotion} onPreview={() => setPreviewing(true)} />
			) : null}
			<DropdownMenu>
				<DropdownMenuTrigger
					render={
						<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${promotion.title}`} />
					}
				>
					<EllipsisIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-44">
					{promotion.status === 'draft' && promotion.draftId ? (
						<DropdownMenuItem render={<Link href={editorHref(promotion.draftId)} />}>
							Edit
						</DropdownMenuItem>
					) : null}
					<DropdownMenuItem onClick={() => setPreviewing(true)}>Preview</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			{previewing ? (
				<PreviewDialog promotion={promotion} onClose={() => setPreviewing(false)} />
			) : null}
		</div>
	);
}

'use client';

// A promotion's one primary action, and its "…" menu (06). Until publishing arrives (Phase 5),
// a draft is edited and a published promotion previewed; Reschedule, Pause, View results,
// Resume and Fix and retry join with their statuses. The menu also changes who can see it
// (design 12): making a promotion public asks first; subscribers only again doesn't. One taken
// down by an admin can only be previewed.
import { useMutation, useQuery } from 'convex/react';
import { EllipsisIcon, GlobeIcon, UsersIcon } from 'lucide-react';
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
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { editorHref, type StudioPromotion } from '@/lib/studio';
import { MakePublicDialog } from '../visibility';

function PreviewDialog({
	promotion,
	onClose
}: {
	promotion: StudioPromotion;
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
	const [confirmingPublic, setConfirmingPublic] = useState(false);
	const [changing, setChanging] = useState(false);
	const [failed, setFailed] = useState(false);
	const setVisibility = useMutation(api.promotions.setVisibility);
	const change = async (visibility: StudioPromotion['visibility']) => {
		setChanging(true);
		setFailed(false);
		try {
			await setVisibility({ promotionId: promotion._id, visibility });
			setConfirmingPublic(false);
		} catch {
			setFailed(true);
		} finally {
			setChanging(false);
		}
	};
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
					{promotion.status === 'published' ||
					promotion.status === 'removed' ||
					promotion.testing ? (
						<DropdownMenuItem render={<Link href={`/studio/report/${promotion._id}`} />}>
							Report
						</DropdownMenuItem>
					) : null}
					{promotion.status === 'removed' ? null : <DropdownMenuSeparator />}
					{promotion.status === 'removed' ? null : promotion.visibility === 'public' ? (
						<DropdownMenuItem disabled={changing} onClick={() => void change('subscribers')}>
							<UsersIcon />
							Make subscribers only
						</DropdownMenuItem>
					) : (
						<DropdownMenuItem
							onClick={() => {
								setFailed(false);
								setConfirmingPublic(true);
							}}
						>
							<GlobeIcon />
							Make public…
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
			{previewing ? (
				<PreviewDialog promotion={promotion} onClose={() => setPreviewing(false)} />
			) : null}
			{confirmingPublic ? (
				<MakePublicDialog
					title={promotion.title}
					pending={changing}
					failed={failed}
					onConfirm={() => void change('public')}
					onClose={() => setConfirmingPublic(false)}
				/>
			) : null}
		</div>
	);
}

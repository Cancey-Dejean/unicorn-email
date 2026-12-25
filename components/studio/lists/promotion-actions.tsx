'use client';

// A promotion's one primary action, and its "…" menu (06). A draft is edited, and so is a
// published promotion (design 37); Reschedule, Pause, View results, Resume and Fix and retry join
// with their statuses. The menu also changes who can see it
// (design 12): making a promotion public asks first; subscribers only again doesn't. One taken
// down by an admin can only be previewed.
import { useMutation } from 'convex/react';
import { EllipsisIcon, GlobeIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { api } from '@/convex/_generated/api';
import { editorHref, type StudioPromotion } from '@/lib/studio';
import { MakePublicDialog } from '../visibility';
import { PreviewDialog } from './preview-dialog';

/** A draft is edited, and so is a published one, to update it or send it again (design 37). */
const editable = (promotion: StudioPromotion) =>
	promotion.status === 'draft' || promotion.status === 'published';

/** The row's button: Edit for a draft or a published one, and Preview otherwise. */
export function PrimaryAction({
	promotion,
	onPreview
}: {
	promotion: StudioPromotion;
	onPreview: () => void;
}) {
	if (editable(promotion) && promotion.draftId) {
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
					{editable(promotion) && promotion.draftId ? (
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

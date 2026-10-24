'use client';

import { EllipsisIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import type { PublicationStatus, StudioPromotion } from '@/designs/mock/studio';

/** The one thing a designer most likely wants to do with a promotion in each status. */
export const primaryAction: Record<PublicationStatus, string> = {
	draft: 'Edit',
	scheduled: 'Reschedule',
	publishing: 'Pause',
	published: 'View results',
	paused: 'Resume',
	failed: 'Fix and retry'
};

export function PromotionActions({ promotion }: { promotion: StudioPromotion }) {
	const cancellable = promotion.status === 'draft' || promotion.status === 'scheduled';
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${promotion.title}`} />
				}
			>
				<EllipsisIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-44">
				<DropdownMenuItem>{primaryAction[promotion.status]}</DropdownMenuItem>
				<DropdownMenuItem>Preview</DropdownMenuItem>
				<DropdownMenuItem>Duplicate</DropdownMenuItem>
				{cancellable ? (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive">
							{promotion.status === 'draft' ? 'Delete draft' : 'Cancel schedule'}
						</DropdownMenuItem>
					</>
				) : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

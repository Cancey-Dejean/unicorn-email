'use client';

// The promotion in a side sheet, as the inbox opens it today (design 02, option 3).
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { Reader } from '@/designs/02-inbox/parts/reader';
import type { OrganizedInbox } from './org-state';

export function ReaderSheet({ org }: { org: OrganizedInbox }) {
	const { inbox } = org;
	return (
		<Sheet open={inbox.opened !== null} onOpenChange={(open) => !open && inbox.close()}>
			<SheetContent
				side="right"
				className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
			>
				<SheetHeader className="sr-only">
					<SheetTitle>{inbox.opened?.title ?? 'Promotion'}</SheetTitle>
					<SheetDescription>From {inbox.opened?.publisher}</SheetDescription>
				</SheetHeader>
				<Reader inbox={inbox} closable={false} className="pt-8" />
			</SheetContent>
		</Sheet>
	);
}

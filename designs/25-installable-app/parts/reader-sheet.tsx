'use client';

// The promotion in a side sheet, as the inbox opens it today (design 02, option 3). Offline it
// opens from the copy on this device.
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { Reader } from '@/designs/02-inbox/parts/reader';
import type { OfflineInbox } from './offline-state';

export function ReaderSheet({ state }: { state: OfflineInbox }) {
	const { inbox } = state;
	return (
		<Sheet open={inbox.opened !== null} onOpenChange={(open) => !open && inbox.close()}>
			<SheetContent
				side="right"
				className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
			>
				<SheetHeader className="sr-only">
					<SheetTitle>{inbox.opened?.title ?? 'Promotion'}</SheetTitle>
					<SheetDescription>
						From {inbox.opened?.publisher}
						{state.online ? '' : ', opened from this device'}
					</SheetDescription>
				</SheetHeader>
				{state.online ? null : (
					<p className="border-b bg-muted px-4 py-2 pe-12 text-xs text-muted-foreground">
						Offline: this is the copy on your device. Links open when you’re back online.
					</p>
				)}
				<Reader inbox={inbox} closable={false} className={state.online ? 'pt-8' : undefined} />
			</SheetContent>
		</Sheet>
	);
}

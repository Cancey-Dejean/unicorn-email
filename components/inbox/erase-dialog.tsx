'use client';

// Deleting promotions permanently, from Deleted (owner's request, 2026-12-25). It can't be undone,
// so it always asks first, with Cancel focused.
import { useMutation } from 'convex/react';
import { useRef, useState } from 'react';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';

export type Erasing = { _id: Id<'inboxDeliveries'>; title: string };

/** `inbox.erase` takes at most this many at once. */
const batchSize = 100;

export function EraseDialog({
	promotions,
	onClose,
	onErased
}: {
	/** What to delete; empty means closed. */
	promotions: Erasing[];
	onClose: () => void;
	/** They are gone. */
	onErased?: () => void;
}) {
	const erase = useMutation(api.inbox.erase);
	const [state, setState] = useState<'asking' | 'erasing' | 'failed'>('asking');
	const cancel = useRef<HTMLButtonElement>(null);
	const erasing = state === 'erasing';
	// Keeps its words while it closes.
	const [shown, setShown] = useState(promotions);
	if (promotions.length && promotions !== shown) setShown(promotions);
	const one = shown.length === 1;

	function close() {
		setState('asking');
		onClose();
	}

	async function confirm() {
		setState('erasing');
		try {
			const ids = promotions.map((p) => p._id);
			for (let i = 0; i < ids.length; i += batchSize) {
				await erase({ deliveryIds: ids.slice(i, i + batchSize) });
			}
			onErased?.();
			close();
		} catch (error) {
			console.error('Could not delete permanently', error);
			setState('failed');
		}
	}

	return (
		<AlertDialog open={promotions.length > 0} onOpenChange={(open) => !open && !erasing && close()}>
			<AlertDialogContent initialFocus={cancel}>
				<AlertDialogHeader>
					<AlertDialogTitle className="leading-snug text-balance wrap-anywhere">
						{one
							? `Permanently delete “${shown[0].title}”?`
							: `Permanently delete ${shown.length} promotions?`}
					</AlertDialogTitle>
					<AlertDialogDescription>
						{one ? 'It' : 'They'} will be permanently deleted and can’t be restored to your inbox.
					</AlertDialogDescription>
				</AlertDialogHeader>
				{state === 'failed' ? (
					<p role="alert" className="text-sm text-destructive">
						That didn’t work. Try again.
					</p>
				) : null}
				<AlertDialogFooter>
					<AlertDialogCancel ref={cancel} disabled={erasing}>
						Cancel
					</AlertDialogCancel>
					<Button
						variant="destructive"
						disabled={erasing}
						focusableWhenDisabled
						onClick={() => void confirm()}
					>
						{erasing ? 'Deleting…' : 'Delete permanently'}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

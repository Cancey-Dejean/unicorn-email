'use client';

// Before the browser's own prompt (design 23, option 2, from hilos): what a browser
// notification is, and that the browser asks next. Only when this browser isn't set up yet.
import { BellRingIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Problem } from './notification-settings';

export function BeforeBrowserAsks({
	publisherName,
	onAllow,
	onClose
}: {
	/** Who it's for, or null when closed. */
	publisherName: string | null;
	/** Turns this browser on; resolves to what went wrong, or null. */
	onAllow: () => Promise<string | null>;
	onClose: () => void;
}) {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const close = () => {
		setProblem(null);
		onClose();
	};
	return (
		<Dialog open={publisherName !== null} onOpenChange={(open) => !open && close()}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader className="items-center text-center">
					<BellRingIcon className="size-8 text-muted-foreground" aria-hidden="true" />
					<DialogTitle>Know when {publisherName} publishes</DialogTitle>
					<DialogDescription>
						A notice on this computer with the promotion’s name, nothing more. Your browser will ask
						next; you can turn it off here any time.
					</DialogDescription>
				</DialogHeader>
				{problem ? <Problem>{problem}</Problem> : null}
				<DialogFooter className="sm:flex-col">
					<Button
						disabled={busy}
						onClick={async () => {
							setBusy(true);
							const result = await onAllow().finally(() => setBusy(false));
							if (result === null) close();
							else setProblem(result);
						}}
					>
						Turn them on
					</Button>
					<Button variant="ghost" onClick={close}>
						{problem ? 'Close' : 'Maybe later'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

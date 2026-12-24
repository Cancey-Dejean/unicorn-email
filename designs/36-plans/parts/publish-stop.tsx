'use client';

// Where a limit is met: pressing Publish in the editor. The promotion is saved whatever happens.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { EditorPage } from '@/designs/35-recurring-campaigns/parts/editor-page';
import { promotions } from '@/designs/mock/data';

export function PublishStop({
	title,
	description,
	done,
	onBack,
	children
}: {
	title: string;
	description: string;
	/** What was settled, shown over the preview once the dialog has closed. */
	done: string | null;
	onBack: () => void;
	children: React.ReactNode;
}) {
	const [open, setOpen] = useState(true);
	return (
		<EditorPage
			promotion={promotions.autumnTable}
			back="Back to promotions"
			onBack={onBack}
			actions={
				<Button size="sm" disabled={done !== null} onClick={() => setOpen(true)}>
					Publish
				</Button>
			}
		>
			{done ? (
				<output className="mx-auto block w-full max-w-3xl rounded-lg border bg-background px-4 py-3 text-sm">
					{done}
				</output>
			) : null}
			<Dialog open={open && done === null} onOpenChange={setOpen}>
				<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						<DialogDescription>{description}</DialogDescription>
					</DialogHeader>
					{children}
				</DialogContent>
			</Dialog>
		</EditorPage>
	);
}

/** One way forward: what it does and its button. */
export function Way({
	title,
	children,
	action
}: {
	title: string;
	children: React.ReactNode;
	action: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
			<div className="grid min-w-0 flex-1 basis-52 gap-0.5">
				<p className="font-medium">{title}</p>
				<p className="text-muted-foreground">{children}</p>
			</div>
			{action}
		</div>
	);
}

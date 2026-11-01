'use client';

// 13 Account and your data · Option 1: One Account page
//
// Account in the user menu opens a short page in the sidebar shell: who you are, then two rows,
// each with its action at the end. Delete asks in a dialog, with a word to type.
//
// Mobbin references (researched through the Mobbin MCP):
// - Grok — https://mobbin.com/screens/f8336774-2fae-41e1-a33f-3d952433b1fc
//   Taken: "Your data" as plain rows, a title and a line on the left and one button on the right.
// - Greptile — https://mobbin.com/screens/9ff8bdbd-7405-45cc-967c-be2ebe409d19
//   Taken: a small dialog that says what is lost and asks for DELETE before the button works.
// - Twenty — https://mobbin.com/screens/8d785b0e-e683-4b58-b5ed-cbe0ceac1d14
//   Taken: the deletion dialog naming exactly what will go.
import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { DeleteDialog, Deleted, WhoPicker } from './parts/account-bits';
import { downloadExport, exportNote, person, useAccountState } from './parts/account-state';

export default function OneAccountPage() {
	const state = useAccountState();
	const [deleting, setDeleting] = useState(false);
	if (state.deleted) return <Deleted state={state} />;
	return (
		<InboxShell title="Account">
			<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 lg:p-8">
				<div>
					<h1 className="text-xl font-semibold">{person.name}</h1>
					<p className="text-sm text-muted-foreground">{person.email}</p>
				</div>
				<Separator />
				<section className="flex flex-wrap items-center justify-between gap-4">
					<div className="min-w-0 flex-1 basis-64">
						<h2 className="text-sm font-medium">Download your data</h2>
						<p className="text-sm text-muted-foreground">
							Your profile, who you follow, your inbox and your reports. {exportNote}
						</p>
					</div>
					<Button variant="outline" onClick={downloadExport}>
						<DownloadIcon />
						Download
					</Button>
				</section>
				<Separator />
				<section className="flex flex-wrap items-center justify-between gap-4">
					<div className="min-w-0 flex-1 basis-64">
						<h2 className="text-sm font-medium">Delete your account</h2>
						<p className="text-sm text-muted-foreground">
							Removes your name, email address, inbox and follows. It can’t be undone.
						</p>
					</div>
					<Button variant="destructive" onClick={() => setDeleting(true)}>
						Delete account
					</Button>
				</section>
			</div>
			<DeleteDialog state={state} open={deleting} onOpenChange={setDeleting} />
			<WhoPicker state={state} />
		</InboxShell>
	);
}

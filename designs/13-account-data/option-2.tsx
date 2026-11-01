'use client';

// 13 Account and your data · Option 2: A dialog over the inbox
//
// Account in the user menu opens a dialog over wherever you are, so there is no new page. Download
// lists exactly what the file holds. Delete replaces the dialog's content, with a word to type.
//
// Mobbin references (researched through the Mobbin MCP):
// - Claude — https://mobbin.com/screens/bbabc6b5-8534-45d8-bdca-a19c9aa6863c
//   Taken: the export dialog listing what the file will include, row by row.
// - Sana — https://mobbin.com/screens/ccf9c61e-23ab-4baf-87f2-d71d148e8dc4
//   Taken: account settings in a dialog over the app, export and delete as separate blocks.
// - StackAI — https://mobbin.com/screens/70497520-f973-4cc8-904d-2e84d47b36f8
//   Taken: typing a phrase in a small panel before the red button works.
import { ArrowLeftIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { Blocked, Deleted, WhatGoes, WhoPicker } from './parts/account-bits';
import {
	cannotUndo,
	confirmWord,
	downloadExport,
	exportIncludes,
	exportNote,
	person,
	useAccountState
} from './parts/account-state';

export default function DialogOverTheInbox() {
	const state = useAccountState();
	const [open, setOpen] = useState(true);
	const [step, setStep] = useState<'account' | 'delete'>('account');
	const [typed, setTyped] = useState('');
	if (state.deleted) return <Deleted state={state} />;
	return (
		<InboxShell title="Inbox">
			<div className="grid place-items-center p-8 text-sm text-muted-foreground">
				<Button variant="outline" onClick={() => setOpen(true)}>
					Open Account, as the user menu would
				</Button>
			</div>
			<Dialog
				open={open}
				onOpenChange={(next) => {
					setOpen(next);
					setStep('account');
					setTyped('');
				}}
			>
				<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
					{step === 'account' ? (
						<>
							<DialogHeader>
								<DialogTitle>Account</DialogTitle>
								<DialogDescription>
									{person.name} · {person.email}
								</DialogDescription>
							</DialogHeader>
							<section className="grid gap-3">
								<div>
									<h2 className="text-sm font-medium">Download your data</h2>
									<p className="text-sm text-muted-foreground">{exportNote}</p>
								</div>
								<ul className="divide-y rounded-lg border text-sm">
									{exportIncludes.map((item) => (
										<li key={item.title} className="grid gap-0.5 px-3 py-2">
											<span className="font-medium">{item.title}</span>
											<span className="text-muted-foreground">{item.detail}</span>
										</li>
									))}
								</ul>
								<Button variant="outline" className="justify-self-start" onClick={downloadExport}>
									<DownloadIcon />
									Download
								</Button>
							</section>
							<section className="grid gap-3 border-t pt-4">
								<div>
									<h2 className="text-sm font-medium">Delete your account</h2>
									<p className="text-sm text-muted-foreground">{cannotUndo}</p>
								</div>
								<Button
									variant="destructive"
									className="justify-self-start"
									onClick={() => setStep('delete')}
								>
									Delete account
								</Button>
							</section>
						</>
					) : (
						<>
							<DialogHeader>
								<Button
									variant="ghost"
									size="sm"
									className="justify-self-start"
									onClick={() => setStep('account')}
								>
									<ArrowLeftIcon />
									Account
								</Button>
								<DialogTitle>Delete your account?</DialogTitle>
								<DialogDescription>{cannotUndo}</DialogDescription>
							</DialogHeader>
							{state.blocked ? (
								<Blocked />
							) : (
								<>
									<WhatGoes />
									<div className="grid gap-2">
										<Label htmlFor="confirm-delete">Type {confirmWord} to confirm</Label>
										<Input
											id="confirm-delete"
											autoComplete="off"
											value={typed}
											onChange={(event) => setTyped(event.target.value)}
										/>
									</div>
									<Button
										variant="destructive"
										disabled={typed.trim() !== confirmWord}
										onClick={state.confirmDelete}
									>
										Delete account
									</Button>
								</>
							)}
						</>
					)}
				</DialogContent>
			</Dialog>
			<WhoPicker state={state} />
		</InboxShell>
	);
}

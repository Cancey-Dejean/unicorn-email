'use client';

// 13 Account and your data · Option 3: Deleting gets its own page
//
// Account is a page of two cards. Delete leads to a page of its own that takes its time: what to
// expect, a nudge to download first, and a box to tick. An owner who can't leave sees why at the top.
//
// Mobbin references (researched through the Mobbin MCP):
// - The New York Times — https://mobbin.com/screens/52105797-62bf-4d3b-8a65-a2266dabae4a
//   Taken: a calm full page, "What to expect", and a checkbox instead of a word to type.
// - Cloudflare — https://mobbin.com/screens/b84e5130-6386-4d7a-98c9-7bd738bc6456
//   Taken: "action required" at the top, saying what must be resolved before you can delete.
// - Hume AI — https://mobbin.com/screens/61210660-ab2a-4e4f-950f-654580852d72
//   Taken: account settings as cards, Delete account in the last one.
// - Dribbble — https://mobbin.com/screens/ae21fb54-cd71-48f1-993e-729f93287cb4
//   Taken: explaining in a sentence what the download holds, right above its button.
import { ArrowLeftIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { Blocked, Deleted, WhatGoes, WhoPicker } from './parts/account-bits';
import {
	cannotUndo,
	downloadExport,
	exportNote,
	person,
	useAccountState
} from './parts/account-state';

export default function DeletingHasItsOwnPage() {
	const state = useAccountState();
	const [page, setPage] = useState<'account' | 'delete'>('account');
	const [sure, setSure] = useState(false);
	if (state.deleted) return <Deleted state={state} />;
	return (
		<InboxShell title={page === 'account' ? 'Account' : 'Delete your account'}>
			{page === 'account' ? (
				<div className="mx-auto grid w-full max-w-2xl gap-4 p-4 lg:p-8">
					<Card>
						<CardHeader>
							<CardTitle>{person.name}</CardTitle>
							<CardDescription>{person.email}</CardDescription>
						</CardHeader>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle>Download your data</CardTitle>
							<CardDescription>
								Your profile, who you follow, your inbox and your reports. {exportNote}
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Button variant="outline" className="w-fit" onClick={downloadExport}>
								<DownloadIcon />
								Download
							</Button>
						</CardContent>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle>Delete your account</CardTitle>
							<CardDescription>
								Removes your name, email address, inbox and follows.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Button variant="destructive" className="w-fit" onClick={() => setPage('delete')}>
								Delete account
							</Button>
						</CardContent>
					</Card>
				</div>
			) : (
				<div className="mx-auto grid w-full max-w-xl gap-6 p-4 lg:p-8">
					<Button
						variant="ghost"
						size="sm"
						className="justify-self-start"
						onClick={() => setPage('account')}
					>
						<ArrowLeftIcon />
						Account
					</Button>
					<div className="grid gap-1">
						<h1 className="text-xl font-semibold">Delete your account</h1>
						<p className="text-sm text-muted-foreground">
							For {person.email}. {cannotUndo}
						</p>
					</div>
					{state.blocked ? <Blocked /> : null}
					<section className="grid gap-2">
						<h2 className="text-sm font-medium">What to expect</h2>
						<WhatGoes />
					</section>
					<section className="grid gap-2">
						<h2 className="text-sm font-medium">Want a copy first?</h2>
						<Button variant="outline" className="justify-self-start" onClick={downloadExport}>
							<DownloadIcon />
							Download your data
						</Button>
					</section>
					{state.blocked ? null : (
						<>
							<div className="flex items-center gap-2">
								<Checkbox
									id="sure"
									checked={sure}
									onCheckedChange={(checked) => setSure(checked === true)}
								/>
								<Label htmlFor="sure">I want to delete my Unicorn Email account.</Label>
							</div>
							<div className="flex gap-2">
								<Button variant="destructive" disabled={!sure} onClick={state.confirmDelete}>
									Delete account
								</Button>
								<Button variant="ghost" onClick={() => setPage('account')}>
									Keep my account
								</Button>
							</div>
						</>
					)}
				</div>
			)}
			<WhoPicker state={state} />
		</InboxShell>
	);
}

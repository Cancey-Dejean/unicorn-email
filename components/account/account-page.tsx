'use client';

// Account (issue 57), from the chosen design (13, option 1): who you are, then downloading your
// data and deleting your account as two rows. Convex decides what can be deleted, in
// `account.deleteMine`; the Clerk user goes last, so a failure there can simply be tried again.
import { useUser } from '@clerk/nextjs';
import { useConvex, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { DownloadIcon } from 'lucide-react';
import Link from 'next/link';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PrivacyLink } from '@/components/privacy/privacy-link';
import { Separator } from '@/components/ui/separator';
import { api } from '@/convex/_generated/api';
import { forgetThisDevice } from '@/lib/offline/store';

const confirmWord = 'DELETE';

const whatGoes = [
	'Your name, email address and picture',
	'Your inbox, including anything you favorited or archived',
	'Who you follow: every publisher stops delivering to you straight away',
	'Your membership of any publisher'
];

const blockedBody = (publishers: string[]) =>
	`You’re the only owner of ${new Intl.ListFormat('en').format(publishers)}, and ${
		publishers.length === 1 ? 'its' : 'their'
	} promotions and followers depend on it. Ask Unicorn Email’s admins to close ${
		publishers.length === 1 ? 'it' : 'them'
	} or give ${publishers.length === 1 ? 'it' : 'them'} a new owner.`;

function saveJson(data: unknown, fileName: string) {
	const url = URL.createObjectURL(
		new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = fileName;
	link.click();
	URL.revokeObjectURL(url);
}

export function AccountPage() {
	const { user } = useUser();
	const convex = useConvex();
	const [deleting, setDeleting] = useState(false);
	const [exporting, setExporting] = useState(false);
	const [exportFailed, setExportFailed] = useState(false);
	const email = user?.primaryEmailAddress?.emailAddress;

	const download = async () => {
		setExporting(true);
		setExportFailed(false);
		try {
			saveJson(await convex.query(api.account.exportData, {}), 'unicorn-email-data.json');
		} catch (error) {
			console.error('Could not export the account', error);
			setExportFailed(true);
		} finally {
			setExporting(false);
		}
	};

	return (
		<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 lg:p-8">
			<div>
				<h1 className="text-xl font-semibold">{user?.fullName || email}</h1>
				{user?.fullName ? <p className="text-sm text-muted-foreground">{email}</p> : null}
			</div>
			<PublishRow />
			<Separator />
			<section className="flex flex-wrap items-center justify-between gap-4">
				<div className="min-w-0 flex-1 basis-64">
					<h2 className="text-sm font-medium">Download your data</h2>
					<p className="text-sm text-muted-foreground">
						Your profile, who you follow, your inbox and your reports. A JSON file, ready to
						download now.
					</p>
					{exportFailed ? (
						<p role="alert" className="mt-1 text-sm text-destructive">
							That didn’t go through. Try again.
						</p>
					) : null}
				</div>
				<Button variant="outline" disabled={exporting} onClick={download}>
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
			<Separator />
			<p className="text-sm text-muted-foreground">
				How we handle your data is in our <PrivacyLink />.
			</p>
			<DeleteDialog open={deleting} onOpenChange={setDeleting} />
		</div>
	);
}

/** Applying to publish, and how an application went. Gone once they are part of a publisher. */
function PublishRow() {
	const application = useQuery(api.publishers.myApplication);
	if (!application || application.state === 'member') return null;
	return (
		<>
			<Separator />
			<section className="flex flex-wrap items-center justify-between gap-4">
				<div className="min-w-0 flex-1 basis-64">
					<h2 className="text-sm font-medium">Publish on Unicorn Email</h2>
					<p className="text-sm text-muted-foreground">
						{application.state === 'waiting'
							? `${application.name} is waiting for review.`
							: application.state === 'declined'
								? `${application.name} wasn’t approved${application.reason ? `: ${application.reason}` : ''}.`
								: 'Send promotions to people who follow you. Needs approval first.'}
					</p>
				</div>
				{application.state === 'waiting' ? null : (
					<Button variant="outline" nativeButton={false} render={<Link href="/apply" />}>
						{application.state === 'declined' ? 'Apply again' : 'Apply to publish'}
					</Button>
				)}
			</section>
		</>
	);
}

function DeleteDialog({
	open,
	onOpenChange
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { user } = useUser();
	const blockers = useQuery(api.account.deleteBlockers, open ? {} : 'skip');
	const deleteMine = useMutation(api.account.deleteMine);
	const [typed, setTyped] = useState('');
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	/** Publishers the server refused over, in case they changed since the dialog opened. */
	const [refused, setRefused] = useState<string[]>([]);
	const blocked = refused.length ? refused : (blockers ?? []);

	const confirm = async () => {
		setBusy(true);
		setFailed(false);
		try {
			await deleteMine({});
			await user?.delete();
			// Nothing of the inbox stays on this device either (issue 73).
			await forgetThisDevice();
			// A full load, so nothing still on screen asks Convex for the account that's gone.
			window.location.assign('/account-deleted');
		} catch (error) {
			console.error('Could not delete the account', error);
			if (error instanceof ConvexError && error.data.code === 'ONLY_OWNER') {
				setRefused(error.data.publishers as string[]);
			} else setFailed(true);
			setBusy(false);
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setTyped('');
				setFailed(false);
				setRefused([]);
				onOpenChange(next);
			}}
		>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{blocked.length ? 'You can’t delete your account yet' : 'Delete your account?'}
					</DialogTitle>
					<DialogDescription>
						{blocked.length
							? blockedBody(blocked)
							: 'This can’t be undone. You can sign up again, but you start from nothing.'}
					</DialogDescription>
				</DialogHeader>
				{blocked.length ? (
					<DialogFooter>
						<Button variant="outline" onClick={() => onOpenChange(false)}>
							Close
						</Button>
					</DialogFooter>
				) : (
					<>
						<div className="grid gap-3 text-sm">
							<p>This removes:</p>
							<ul className="grid list-disc gap-1 ps-5">
								{whatGoes.map((line) => (
									<li key={line}>{line}</li>
								))}
							</ul>
							<p className="text-muted-foreground">
								Records other people rely on stay, without your name: that a consent was given or
								revoked, reports you made (without your note), and promotions you published.
							</p>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="confirm-delete">Type {confirmWord} to confirm</Label>
							<Input
								id="confirm-delete"
								autoComplete="off"
								value={typed}
								onChange={(event) => setTyped(event.target.value)}
							/>
						</div>
						{failed ? (
							<p role="alert" className="text-sm text-destructive">
								That didn’t go through. Try again.
							</p>
						) : null}
						<DialogFooter>
							<Button variant="outline" onClick={() => onOpenChange(false)}>
								Cancel
							</Button>
							<Button
								variant="destructive"
								disabled={busy || blockers === undefined || typed.trim() !== confirmWord}
								onClick={confirm}
							>
								Delete account
							</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}

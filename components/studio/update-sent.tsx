'use client';

// Changing a promotion that has already gone out, without sending it again, from the chosen design
// (37, option 1: choose in the Publish panel).
import { useMutation } from 'convex/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { StatusBadge } from './lists/status-badge';
import { followersOf, type Campaign } from './publish-flow';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

const ways = [
	{
		value: 'update',
		title: 'Update the one they have',
		text: 'It changes in every inbox. Nobody is notified, and read stays read.'
	},
	{
		value: 'again',
		title: 'Send it again',
		text: 'A new, unread copy arrives and people are notified. It counts as a send.'
	}
] as const;
type Way = (typeof ways)[number]['value'];

/** The one question the panel asks once a sent promotion has been changed. */
export function UpdateChoice({
	sent,
	why,
	onUpdate,
	onSendAgain,
	children
}: {
	/** The send that would be updated. */
	sent: Campaign;
	/** Why the draft can't go out yet, or null when it can. */
	why: string | null;
	/** Resolves to why it was refused, or null once done. */
	onUpdate: () => Promise<string | null>;
	onSendAgain: () => void;
	/** The checks, when they found something. */
	children?: React.ReactNode;
}) {
	const [way, setWay] = useState<Way>('update');
	const [updating, setUpdating] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);
	const updates = way === 'update';
	const shownWhy = updates ? why : null;
	return (
		<>
			<div className="grid grid-cols-1 gap-4 p-4">
				<div className="grid justify-items-start gap-2">
					<StatusBadge status="published" />
					<h2 className="text-base font-semibold">You’ve changed this promotion</h2>
					<p className="text-sm text-muted-foreground">
						<span className="inline-block first-letter:uppercase">
							{followersOf({ followers: sent.delivered, topics: sent.topics })}
						</span>{' '}
						got it on {dateFormat.format(sent.startedAt)}, without these changes.
					</p>
				</div>
				{sent.updateRejected ? (
					<p role="alert" className="text-sm text-destructive">
						Unicorn Email’s admins didn’t approve your last update: {sent.updateRejected}. Followers
						kept the version they had.
					</p>
				) : null}
				<fieldset className="grid gap-2" disabled={updating}>
					<legend className="sr-only">What to do with the changes</legend>
					{ways.map(({ value, title, text }) => (
						<label
							key={value}
							className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
						>
							<input
								type="radio"
								name="update-way"
								className="row-span-2 mt-0.5 size-4 accent-primary outline-none"
								checked={way === value}
								onChange={() => {
									setWay(value);
									setRefusal(null);
								}}
							/>
							<span className="font-medium">{title}</span>
							<span className="text-muted-foreground">{text}</span>
						</label>
					))}
				</fieldset>
			</div>
			{updates ? children : null}
			<div className="grid gap-2 p-4 pt-0">
				{updates ? (
					<p className="text-xs text-muted-foreground">
						The subject and preheader stay as sent. To change them, send it again.
					</p>
				) : null}
				{refusal ? (
					<p role="alert" className="text-sm text-destructive">
						{refusal}
					</p>
				) : null}
				<Button
					disabled={updating || shownWhy !== null}
					aria-describedby={shownWhy ? 'update-why' : undefined}
					onClick={() => {
						if (!updates) return onSendAgain();
						setUpdating(true);
						setRefusal(null);
						void onUpdate()
							.then(setRefusal)
							.finally(() => setUpdating(false));
					}}
				>
					{updates ? (updating ? 'Updating…' : 'Update') : 'Continue'}
				</Button>
				{shownWhy ? (
					<p id="update-why" className="text-xs text-muted-foreground">
						{shownWhy}
					</p>
				) : null}
			</div>
		</>
	);
}

/** Under the editor's bar while an update waits for Unicorn Email's admins, with the way out. */
export function UpdateInReview({ campaignId }: { campaignId: Id<'campaigns'> }) {
	const withdraw = useMutation(api.campaigns.withdrawUpdate);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	return (
		<div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 pb-2 text-sm">
			<output className="text-muted-foreground">
				Unicorn Email is checking your update. Followers keep the version they have until it’s
				approved.
			</output>
			<Button
				size="sm"
				variant="outline"
				disabled={busy}
				onClick={() => {
					setBusy(true);
					setFailed(false);
					withdraw({ campaignId })
						.catch(() => setFailed(true))
						.finally(() => setBusy(false));
				}}
			>
				Take it back
			</Button>
			{failed ? (
				<span role="alert" className="text-xs text-destructive">
					Couldn’t take it back. Try again.
				</span>
			) : null}
		</div>
	);
}

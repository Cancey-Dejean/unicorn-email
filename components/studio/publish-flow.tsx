'use client';

// The publishing steps of the Publish panel, from the chosen design (08, option 3: stay in the
// editor): when, confirm, and the campaign's status, with the design's wording. The audience is
// only ever a total. A test send goes to the designer's own inbox only (issue 50); a failed
// send (issue 49) offers Try again, which resumes it. Scheduling (Later) and Pause come with 51.
import { useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { CheckIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { StatusBadge } from './lists/status-badge';

export type Publishing = NonNullable<FunctionReturnType<typeof api.campaigns.forDraft>>;
export type Campaign = NonNullable<Publishing['latest']>;

const followersOf = (n: number) => `${formatCount(n)} ${n === 1 ? 'follower' : 'followers'}`;

/** The audience, as one total, counted again when it goes out. */
export function AudienceLine({ followers, publisher }: { followers: number; publisher: string }) {
	return (
		<div className="flex items-start gap-3 text-sm">
			<UsersIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
			<p>
				<span className="font-medium tabular-nums">{followersOf(followers)}</span> of {publisher}{' '}
				will receive it.
				<span className="block text-muted-foreground">
					Counted again when it goes out, so anyone who unfollows before then is skipped.
				</span>
			</p>
		</div>
	);
}

/** Now, or Later once scheduling exists (issue 51). */
export function WhenChoice() {
	const choices = [
		{ value: 'now', title: 'Now', hint: 'Starts as soon as you confirm', disabled: false },
		{ value: 'later', title: 'Later', hint: 'Pick a date and time', disabled: true }
	];
	return (
		<fieldset className="grid gap-3">
			<legend className="sr-only">When to publish</legend>
			<div className="grid grid-cols-2 gap-2">
				{choices.map((choice) => (
					<label
						key={choice.value}
						className={cn(
							'rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
							choice.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
							choice.value === 'now' && 'border-primary bg-accent/50'
						)}
					>
						<input
							type="radio"
							name="publish-when"
							className="sr-only"
							value={choice.value}
							defaultChecked={choice.value === 'now'}
							disabled={choice.disabled}
							aria-describedby={choice.disabled ? 'publish-later-why' : undefined}
						/>
						<span className="block font-medium">{choice.title}</span>
						<span className="block text-muted-foreground">{choice.hint}</span>
					</label>
				))}
			</div>
			<p id="publish-later-why" className="text-xs text-muted-foreground">
				Scheduling for later comes next.
			</p>
		</fieldset>
	);
}

/** Sends the draft to the designer's own inbox first, as a test. */
export function TestSend({ onSend }: { onSend: () => Promise<string | null> }) {
	const [state, setState] = useState<'ready' | 'sending' | 'sent'>('ready');
	const [problem, setProblem] = useState<string | null>(null);
	if (state === 'sent') {
		return (
			<output className="flex items-center gap-1.5 text-sm text-muted-foreground">
				<CheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" /> Test sent to your
				own inbox.
			</output>
		);
	}
	return (
		<div className="grid gap-1">
			<Button
				variant="link"
				className="h-auto justify-start p-0"
				disabled={state === 'sending'}
				onClick={() => {
					setState('sending');
					setProblem(null);
					void onSend().then((refusal) => {
						setProblem(refusal);
						setState(refusal ? 'ready' : 'sent');
					});
				}}
			>
				{state === 'sending' ? 'Sending a test…' : 'Send a test to my inbox first'}
			</Button>
			{problem ? (
				<p role="alert" className="text-xs text-destructive">
					{problem}
				</p>
			) : null}
		</div>
	);
}

/** States plainly what cannot be undone. */
export function ConfirmText({ followers }: { followers: number }) {
	return (
		<div>
			<p className="text-sm">
				This starts delivering straight away to{' '}
				<span className="font-medium tabular-nums">{followersOf(followers)}</span>.
			</p>
			<p className="mt-2 text-sm text-muted-foreground">
				A copy that has been delivered cannot be changed or taken back. You can pause the rest while
				it is still going out.
			</p>
		</div>
	);
}

const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

function finished(at: number) {
	const day = new Date(at).toDateString() === new Date().toDateString();
	return `${day ? 'today' : `on ${dateFormat.format(at)}`} at ${timeFormat.format(at)}`;
}

/** "x of y delivered". More can follow than were counted at the start. */
function deliveredOf(campaign: Campaign) {
	const total = Math.max(campaign.audience, campaign.delivered);
	return { total, text: `${formatCount(campaign.delivered)} of ${formatCount(total)} delivered` };
}

/** What happened after publishing, with the one action that matters. */
export function CampaignStatus({
	campaign,
	onPublishChanges,
	onTryAgain
}: {
	campaign: Campaign;
	/** Starts the panel over to publish the changed draft as the next revision. */
	onPublishChanges: () => void;
	/** Resumes a failed campaign where it stopped. Rejects when it can't. */
	onTryAgain: () => Promise<void>;
}) {
	const [trying, setTrying] = useState(false);
	const [refused, setRefused] = useState(false);
	const { total, text } = deliveredOf(campaign);
	const percent = total ? Math.round((campaign.delivered / total) * 100) : 100;

	if (campaign.status === 'failed') {
		// A failure is announced at once, and says what reached whom.
		return (
			<div role="alert">
				<StatusBadge status="failed" />
				<h2 className="mt-2 font-semibold">Publishing failed</h2>
				<p className="mt-2 text-sm">
					{campaign.delivered
						? `${formatCount(campaign.delivered)} of ${formatCount(total)} followers got it before it stopped.`
						: 'Nothing was delivered.'}
				</p>
				<p className="mt-2 text-sm text-muted-foreground">
					Something went wrong while it was going out. Trying again sends it only to those who
					haven’t got it yet.
				</p>
				{refused ? (
					<p className="mt-2 text-sm text-destructive">Couldn’t try again. Try once more.</p>
				) : null}
				<div className="mt-4 flex flex-wrap gap-2">
					<Button
						disabled={trying}
						onClick={() => {
							setTrying(true);
							setRefused(false);
							onTryAgain()
								.catch(() => setRefused(true))
								.finally(() => setTrying(false));
						}}
					>
						{trying ? 'Trying again…' : 'Try again'}
					</Button>
					<Link href="/studio/promotions" className={buttonVariants({ variant: 'ghost' })}>
						Back to promotions
					</Link>
				</div>
			</div>
		);
	}

	const copy =
		campaign.status === 'publishing'
			? {
					title: `Publishing to ${followersOf(campaign.audience)}`,
					text: 'You can leave this page. Publishing carries on without you.'
				}
			: {
					title: `Published to ${followersOf(campaign.audience)}`,
					text: `Finished ${finished(campaign.finishedAt ?? campaign.startedAt)}. It is now in their inboxes.`
				};
	return (
		<output className="block">
			<StatusBadge status={campaign.status} />
			<h2 className="mt-2 font-semibold">{copy.title}</h2>
			<progress
				className="mt-3 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
				aria-label="Delivered"
				value={percent}
				max={100}
			/>
			<p className="mt-1.5 text-sm tabular-nums">{text}</p>
			<p className="mt-2 text-sm text-muted-foreground">{copy.text}</p>
			{campaign.status === 'published' ? (
				<div className="mt-4 flex flex-wrap gap-2">
					{campaign.draftChanged ? (
						<Button onClick={onPublishChanges}>Publish changes</Button>
					) : null}
					<Link href="/studio/promotions" className={buttonVariants({ variant: 'ghost' })}>
						Back to promotions
					</Link>
				</div>
			) : null}
		</output>
	);
}

/** With the panel closed, one quiet line under the bar keeps the status in view. */
export function PublishStatusLine({ templateId }: { templateId: Id<'templates'> }) {
	const campaign = useQuery(api.campaigns.forDraft, { templateId })?.latest;
	if (!campaign) return null;
	return (
		<output className="flex items-center justify-center gap-2 pb-2 text-sm">
			<StatusBadge status={campaign.status} className="bg-background" />
			<span className="text-muted-foreground tabular-nums">
				{campaign.status === 'failed' && !campaign.delivered
					? 'Nothing was delivered'
					: deliveredOf(campaign).text}
			</span>
		</output>
	);
}

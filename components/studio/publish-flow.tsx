'use client';

// The publishing steps of the Publish panel, from the chosen design (08, option 3: stay in the
// editor): when, confirm, and the campaign's status, with the design's wording. The audience is
// only ever a total. A test send goes to the designer's own inbox only (issue 50); a failed
// send (issue 49) offers Try again, which resumes it; scheduling, pause and stop are issue 51.
import { useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { CheckIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { eachOf } from '@/convex/lib/subjects';
import { listed } from '@/convex/lib/topics';
import { atLabel } from '@/lib/rate-limits';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { StatusBadge } from './lists/status-badge';
import { UpdateInReview } from './update-sent';
import { SeriesNotice } from './series/series-notice';
import { hoursLabel } from './subject-test';

export type Publishing = NonNullable<FunctionReturnType<typeof api.campaigns.forDraft>>;
export type Campaign = NonNullable<Publishing['latest']>;

/** Who a send reaches. By topic (issue 79) the number is rounded, so it says "about". */
export type Audience = {
	followers: number;
	/** The names of the topics it is about; absent for everyone. */
	topics?: string[];
};

export const followersOf = ({ followers: n, topics }: Audience) =>
	`${topics ? 'about ' : ''}${formatCount(n)} ${n === 1 ? 'follower' : 'followers'}`;

/** A campaign's own audience, as counted when it was published or started. */
export const audienceOfCampaign = ({ audience, topics }: Campaign): Audience => ({
	followers: audience,
	topics
});

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

/** The reader's time zone by name, such as "Eastern Time". */
export const timeZoneName =
	new Intl.DateTimeFormat('en', { timeZoneName: 'longGeneric' })
		.formatToParts(new Date())
		.find((part) => part.type === 'timeZoneName')?.value ?? 'local time';

/** `yyyy-mm-dd` and `hh:mm` of a time, in the reader's zone, for date and time inputs. */
export function inputsOf(at: number) {
	const d = new Date(at);
	const pad = (n: number) => String(n).padStart(2, '0');
	return {
		date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
		time: `${pad(d.getHours())}:${pad(d.getMinutes())}`
	};
}

/** Now or Later, with the date and time when Later is chosen. */
export type When = { when: 'now' | 'later'; date: string; time: string };

/** The time Later means, or null when the date or time isn't complete. */
export function laterAt({ date, time }: When) {
	const at = Date.parse(`${date}T${time}`);
	return Number.isNaN(at) ? null : at;
}

/** Tomorrow at 9:00 AM, where Later starts. */
export function defaultWhen(): When {
	const now = new Date();
	const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9).getTime();
	return { when: 'now', ...inputsOf(at) };
}

/** The audience, as one total, counted again when it goes out. */
export function AudienceLine({ publisher, ...audience }: Audience & { publisher: string }) {
	return (
		<div className="flex items-start gap-3 text-sm">
			<UsersIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
			<p>
				<span className="inline-block font-medium tabular-nums first-letter:uppercase">
					{followersOf(audience)}
				</span>{' '}
				of {publisher} will receive it.
				<span className="block text-muted-foreground">
					{audience.topics
						? `Those who chose ${listed(audience.topics)}, and those who get everything. `
						: null}
					Counted again when it goes out, so anyone who unfollows before then is skipped.
				</span>
			</p>
		</div>
	);
}

const choices = [
	{ value: 'now', title: 'Now', hint: 'Starts as soon as you confirm' },
	{ value: 'later', title: 'Later', hint: 'Pick a date and time' }
] as const;

/** Now or later, as two plain choices; the date and time appear only when they are needed. */
export function WhenChoice({ value, onChange }: { value: When; onChange: (next: When) => void }) {
	return (
		<fieldset className="grid gap-3">
			<legend className="sr-only">When to publish</legend>
			<div className="grid grid-cols-2 gap-2">
				{choices.map((choice) => (
					<label
						key={choice.value}
						className={cn(
							'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
							value.when === choice.value && 'border-primary bg-accent/50'
						)}
					>
						<input
							type="radio"
							name="publish-when"
							className="sr-only"
							value={choice.value}
							checked={value.when === choice.value}
							onChange={() => onChange({ ...value, when: choice.value })}
						/>
						<span className="block font-medium">{choice.title}</span>
						<span className="block text-muted-foreground">{choice.hint}</span>
					</label>
				))}
			</div>
			{value.when === 'later' ? (
				<>
					<div className="grid grid-cols-2 gap-2">
						<div className="grid gap-1.5">
							<Label htmlFor="publish-date">Date</Label>
							<Input
								id="publish-date"
								type="date"
								value={value.date}
								onChange={(event) => onChange({ ...value, date: event.target.value })}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="publish-time">Time</Label>
							<Input
								id="publish-time"
								type="time"
								value={value.time}
								onChange={(event) => onChange({ ...value, time: event.target.value })}
							/>
						</div>
					</div>
					<p className="text-xs text-muted-foreground">Your time zone, {timeZoneName}.</p>
				</>
			) : null}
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

/** The confirm step's title, which names the action. */
export const confirmTitle = (at: number | null, testing = false) =>
	at === null ? (testing ? 'Start the test?' : 'Publish now?') : `Schedule for ${atLabel(at)}?`;

/** States plainly what cannot be undone. `at` is the time chosen with Later, or null for now. */
export function ConfirmText({
	audience,
	at,
	test,
	isPublic = false,
	issue = false
}: {
	audience: Audience;
	at: number | null;
	/** Two subjects are tried on part of them first (issue 79). */
	test?: { share: number; hours: number };
	/** It will also show on the publisher's public brand page. */
	isPublic?: boolean;
	/** It approves a series' next issue (issue 79). */
	issue?: boolean;
}) {
	const total = <span className="font-medium tabular-nums">{followersOf(audience)}</span>;
	const { topics } = audience;
	const each = test && eachOf(audience.followers, test.share);
	return (
		<div>
			<p className="text-sm">
				{at === null ? (
					<>
						This starts {test ? 'going out' : 'delivering'} straight away to {total}
						{topics ? `: those who chose ${listed(topics)}, and those who get everything` : null}.
					</>
				) : (
					<>
						This goes out {atLabel(at)} to{' '}
						{topics
							? `those who by then chose ${listed(topics)}, or get everything, `
							: 'everyone following then, about '}
						{total}.
					</>
				)}
				{test && each !== undefined ? (
					<>
						{' '}
						About {formatCount(each)} of them get subject A and about {formatCount(each)} get
						subject B first. In {hoursLabel(test.hours)}, the one opened more goes to the other{' '}
						{formatCount(audience.followers - each * 2)} or so.
					</>
				) : null}
				{isPublic
					? at === null
						? ' It also shows on your public brand page, where anyone can read it.'
						: ' Once it goes out, it also shows on your public brand page, where anyone can read it.'
					: null}
			</p>
			<p className="mt-2 text-sm text-muted-foreground">
				{at === null
					? 'A copy that has been delivered cannot be taken back. You can pause the rest while it is still going out, and update what it says once it’s out.'
					: issue
						? 'You can take this back until then, and if anyone changes the draft it needs approving again. Delivered copies cannot be taken back, but you can update what they say.'
						: 'You can change or cancel it until it starts. After that, delivered copies cannot be taken back, but you can update what they say.'}
			</p>
		</div>
	);
}

/** "Oct 14 at 10:31 AM", as "today…" when it is. */
function finished(at: number) {
	const today = new Date(at).toDateString() === new Date().toDateString();
	return today
		? `today at ${timeFormat.format(at)}`
		: `on ${dateFormat.format(at)} at ${timeFormat.format(at)}`;
}

/** "x of y delivered". More can follow than were counted at the start. */
function deliveredOf(campaign: Campaign) {
	const total = Math.max(campaign.audience, campaign.delivered);
	return {
		total,
		text: `${campaign.topics ? 'About ' : ''}${formatCount(campaign.delivered)} of ${formatCount(total)} delivered`
	};
}

/** The status card's actions. Each resolves once done, and rejects when it was refused. */
export type CampaignActions = {
	/** Starts the panel over, to publish a rejected send again. */
	publishChanges: () => void;
	/** Opens the when step to pick a new time for a scheduled campaign. */
	reschedule: () => void;
	tryAgain: () => Promise<void>;
	pause: () => Promise<void>;
	resume: () => Promise<void>;
	/** Cancel schedule, or Stop for good. */
	cancel: () => Promise<void>;
	/** Shows a published one as followers see it. */
	preview: () => void;
};

/** One button of the status card, with its own busy state. */
function ActionButton({
	label,
	busyLabel,
	variant,
	run
}: {
	label: string;
	busyLabel: string;
	variant?: 'default' | 'ghost';
	run: () => Promise<void> | void;
}) {
	const [busy, setBusy] = useState(false);
	const [refused, setRefused] = useState(false);
	return (
		<>
			<Button
				variant={variant}
				disabled={busy}
				onClick={() => {
					setBusy(true);
					setRefused(false);
					void Promise.resolve(run())
						.catch(() => setRefused(true))
						.finally(() => setBusy(false));
				}}
			>
				{busy ? busyLabel : label}
			</Button>
			{refused ? (
				<p role="alert" className="basis-full text-sm text-destructive">
					That didn’t work. Close the panel, open it again and try once more.
				</p>
			) : null}
		</>
	);
}

const backToPromotions = (
	<Link href="/studio/promotions" className={buttonVariants({ variant: 'ghost' })}>
		Back to promotions
	</Link>
);

/** What the status says while two subjects are being tested (issue 79). */
const testing = ({ hours, endsAt }: NonNullable<Campaign['test']>) => ({
	title: 'Testing two subjects',
	text: endsAt
		? `The one opened more goes to everyone else ${atLabel(endsAt)}. You can leave this page.`
		: `The test’s copies are going out. ${hoursLabel(hours)} after that, the one opened more goes to everyone else.`
});

/** What happened after publishing, with the one action that matters. Never for a cancelled one. */
export function CampaignStatus({
	campaign,
	reportHref,
	actions
}: {
	campaign: Campaign;
	/** Its report, which a subject test links to. */
	reportHref: string;
	actions: CampaignActions;
}) {
	if (campaign.status === 'canceled') return null;
	const { total, text } = deliveredOf(campaign);
	const percent = total ? Math.round((campaign.delivered / total) * 100) : 100;

	if (campaign.status === 'review') {
		// New publishers' sends wait for Unicorn Email's admins before anything goes out (issue 64).
		return (
			<output className="block">
				<StatusBadge status="review" />
				<h2 className="mt-2 font-semibold">Waiting for review</h2>
				<p className="mt-2 text-sm">
					{campaign.scheduledFor
						? `Once approved, it goes out ${atLabel(campaign.scheduledFor)}, or straight away if that time has passed.`
						: 'Once approved, it goes out to your followers straight away.'}
				</p>
				<p className="mt-2 text-sm text-muted-foreground">
					Unicorn Email checks sends from new publishers before they go out. Nothing has gone out
					yet, and you can withdraw it until it’s approved.
				</p>
				<div className="mt-4 flex flex-wrap gap-2">
					<ActionButton
						variant="ghost"
						label="Withdraw"
						busyLabel="Withdrawing…"
						run={actions.cancel}
					/>
					{backToPromotions}
				</div>
			</output>
		);
	}

	if (campaign.status === 'rejected') {
		return (
			<div role="alert">
				<StatusBadge status="rejected" />
				<h2 className="mt-2 font-semibold">Not approved</h2>
				<p className="mt-2 text-sm">
					Unicorn Email’s admins didn’t approve this send
					{campaign.rejectedReason ? `: ${campaign.rejectedReason}` : ''}. Nothing went out.
				</p>
				<p className="mt-2 text-sm text-muted-foreground">You can change it and publish again.</p>
				<div className="mt-4 flex flex-wrap gap-2">
					<Button onClick={actions.publishChanges}>Publish again</Button>
					{backToPromotions}
				</div>
			</div>
		);
	}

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
				<div className="mt-4 flex flex-wrap gap-2">
					<ActionButton label="Try again" busyLabel="Trying again…" run={actions.tryAgain} />
					{backToPromotions}
				</div>
			</div>
		);
	}

	const copy = {
		scheduled: {
			title: `Scheduled for ${atLabel(campaign.scheduledFor ?? campaign.startedAt)}`,
			text: `${campaign.test ? 'It tests two subjects first. ' : ''}Nothing has gone out yet. You can change or cancel it until it starts.`
		},
		publishing: campaign.test
			? testing(campaign.test)
			: {
					title: `Publishing to ${followersOf(audienceOfCampaign(campaign))}`,
					text: 'You can leave this page. Publishing carries on without you.'
				},
		paused: {
			title: 'Paused',
			text: 'Followers who already have it keep it. Resume to deliver to the rest, or leave it here.'
		},
		published: {
			// Updated without sending it again (design 37).
			title: `${campaign.updatedAt ? 'Updated for' : 'Published to'} ${followersOf(audienceOfCampaign(campaign))}`,
			text: campaign.updatedAt
				? `Updated ${finished(campaign.updatedAt)}. Nobody was notified. It first went out ${finished(campaign.startedAt)}.`
				: `Finished ${finished(campaign.finishedAt ?? campaign.startedAt)}. It is now in their inboxes.`
		}
	}[campaign.status];

	return (
		<output className="block">
			<StatusBadge status={campaign.status} testing={campaign.test !== undefined} />
			<h2 className="mt-2 font-semibold">{copy.title}</h2>
			{campaign.status !== 'scheduled' ? (
				<>
					<progress
						className="mt-3 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
						aria-label="Delivered"
						value={percent}
						max={100}
					/>
					<p className="mt-1.5 text-sm tabular-nums">{text}</p>
				</>
			) : null}
			<p className="mt-2 text-sm text-muted-foreground">{copy.text}</p>
			<div className="mt-4 flex flex-wrap gap-2">
				{campaign.status === 'scheduled' ? (
					<>
						<Button onClick={actions.reschedule}>Reschedule</Button>
						<ActionButton
							variant="ghost"
							label="Cancel schedule"
							busyLabel="Cancelling…"
							run={actions.cancel}
						/>
					</>
				) : campaign.status === 'publishing' ? (
					<>
						{campaign.test?.endsAt ? (
							<Link href={reportHref} className={buttonVariants()}>
								See the test
							</Link>
						) : null}
						<ActionButton
							variant={campaign.test?.endsAt ? 'ghost' : 'default'}
							label="Pause"
							busyLabel="Pausing…"
							run={actions.pause}
						/>
					</>
				) : campaign.status === 'paused' ? (
					<>
						<ActionButton label="Resume" busyLabel="Resuming…" run={actions.resume} />
						<ActionButton
							variant="ghost"
							label="Stop for good"
							busyLabel="Stopping…"
							run={actions.cancel}
						/>
					</>
				) : (
					<>
						<Button variant="outline" onClick={actions.preview}>
							See it as a reader
						</Button>
						{backToPromotions}
					</>
				)}
			</div>
		</output>
	);
}

/** After a cancelled schedule or a stop, the one line above the panel's start. */
export function stoppedNote(campaign: Campaign) {
	return campaign.delivered
		? `Stopped after ${formatCount(campaign.delivered)} of ${formatCount(deliveredOf(campaign).total)} were delivered.`
		: 'The scheduled send was cancelled.';
}

/** With the panel closed, one quiet line under the bar keeps the status in view. */
export function PublishStatusLine({ templateId }: { templateId: Id<'templates'> }) {
	const info = useQuery(api.campaigns.forDraft, { templateId });
	if (info?.series) return <SeriesNotice issue={info.series} latest={info.latest} />;
	if (info?.sent?.updateHeld) return <UpdateInReview campaignId={info.sent._id} />;
	const campaign = info?.latest;
	if (!campaign || campaign.status === 'canceled') return null;
	return (
		<output className="flex items-center justify-center gap-2 pb-2 text-sm">
			<StatusBadge
				status={campaign.status}
				testing={campaign.test !== undefined}
				className="bg-background"
			/>
			<span className="text-muted-foreground tabular-nums">
				{campaign.status === 'review'
					? 'Waiting for Unicorn Email to approve it'
					: campaign.status === 'rejected'
						? `Not approved${campaign.rejectedReason ? `: ${campaign.rejectedReason}` : ''}`
						: campaign.status === 'scheduled'
							? `Goes out ${atLabel(campaign.scheduledFor ?? campaign.startedAt)}`
							: campaign.status === 'failed' && !campaign.delivered
								? 'Nothing was delivered'
								: `${deliveredOf(campaign).text}${
										campaign.status === 'published' && campaign.updatedAt
											? ` · Updated ${finished(campaign.updatedAt)}`
											: ''
									}`}
			</span>
		</output>
	);
}

'use client';

// Standing (issue 66), from the chosen design (18, option 2, "Your standing"): whether the
// publisher can publish, every takedown and suspension admins decided about them with its
// reason, and their appeals in a tab of their own. A decision still in force can be appealed
// once, by an owner or admin; the row then says where the appeal stands.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import type { FunctionReturnType } from 'convex/server';
import {
	ChevronDownIcon,
	CircleCheckIcon,
	CircleDashedIcon,
	CircleSlashIcon,
	HourglassIcon,
	ScaleIcon,
	SendIcon,
	type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { maxAppealLength } from '@/convex/lib/appeals';
import { cn } from '@/lib/utils';
import { useStudioPublisher } from '../lists/use-studio-publisher';

type StandingData = FunctionReturnType<typeof api.appeals.standing>;
type Action = StandingData['actions'][number];
type AppealStatus = 'none' | NonNullable<Action['appeal']>['status'];

const formatDay = (time: number) =>
	new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const appealLook: Record<AppealStatus, { label: string; icon: LucideIcon; tone: string }> = {
	none: { label: 'Not appealed', icon: CircleDashedIcon, tone: 'text-muted-foreground' },
	waiting: {
		label: 'Appeal waiting',
		icon: HourglassIcon,
		tone: 'text-amber-700 dark:text-amber-400'
	},
	upheld: { label: 'Decision upheld', icon: ScaleIcon, tone: 'text-muted-foreground' },
	reversed: {
		label: 'Reversed',
		icon: CircleCheckIcon,
		tone: 'text-emerald-700 dark:text-emerald-400'
	}
};

function AppealBadge({ status }: { status: AppealStatus }) {
	const { label, icon: Icon, tone } = appealLook[status];
	return (
		<Badge variant="outline" className={cn('gap-1', tone)}>
			<Icon />
			{label}
		</Badge>
	);
}

/** What a decision means for the publisher, said plainly. */
function effects(action: Action) {
	if (action.kind === 'takedown') {
		return action.inForce
			? [
					'Subscribers can no longer read it, in their inbox or on your brand page.',
					'Your other promotions aren’t affected, and you can keep publishing.'
				]
			: ['It’s back: subscribers can read it again.'];
	}
	return action.inForce
		? [
				'You can’t publish or schedule, and anything scheduled was cancelled.',
				'Promotions already delivered stay in inboxes, and your followers are kept.'
			]
		: ['It’s over: you can publish again.'];
}

const titleOf = (action: Action) =>
	action.kind === 'takedown' ? 'A promotion was taken down' : 'Your publisher was suspended';

export function Standing() {
	const publisher = useStudioPublisher();
	if (publisher === undefined) return <Loading />;
	if (publisher === null) {
		return (
			<p className="mx-auto max-w-3xl p-4 text-sm text-muted-foreground md:p-6">
				Standing is for publishers. Apply to publish first.
			</p>
		);
	}
	return <StandingFor publisherId={publisher._id} />;
}

function Loading() {
	return (
		<div className="mx-auto grid max-w-3xl gap-3 p-4 md:p-6" aria-busy="true">
			<output className="sr-only">Loading…</output>
			<div className="grid gap-3 sm:grid-cols-2">
				<Skeleton className="h-28" />
				<Skeleton className="h-28" />
			</div>
			<Skeleton className="h-8 w-56" />
			<Skeleton className="h-20" />
		</div>
	);
}

function StandingFor({ publisherId }: { publisherId: Id<'publishers'> }) {
	const standing = useQuery(api.appeals.standing, { publisherId });
	if (standing === undefined) return <Loading />;
	const suspended = standing.status === 'suspended';
	const appeals = standing.actions.filter((a) => a.appeal !== null);
	return (
		<div className="mx-auto grid max-w-3xl gap-6 p-4 md:p-6">
			<div className="grid gap-3 sm:grid-cols-2">
				<section className="rounded-lg border p-4">
					<h2 className="text-sm font-medium">Publishing</h2>
					<p
						className={cn(
							'mt-2 flex items-center gap-1.5 font-semibold',
							suspended
								? 'text-destructive'
								: standing.status === 'pending'
									? 'text-muted-foreground'
									: 'text-emerald-700 dark:text-emerald-400'
						)}
					>
						{suspended ? (
							<CircleSlashIcon className="size-4" />
						) : (
							<CircleCheckIcon className="size-4" />
						)}
						{suspended
							? 'Suspended'
							: standing.status === 'pending'
								? 'Waiting for approval'
								: 'You can publish'}
					</p>
					<p className="mt-1 text-sm text-muted-foreground">
						{suspended
							? `${standing.statusReason ?? 'An admin suspended you'}. Nothing can be published or scheduled until this is resolved.`
							: 'Admins step in only when a promotion breaks the rules.'}
					</p>
				</section>
				<section className="rounded-lg border p-4">
					<h2 className="text-sm font-medium">What admins look for</h2>
					<p className="mt-2 text-sm text-muted-foreground">
						Offers that match your site, your own brand, nothing harmful. Each action below says
						which it was about.
					</p>
				</section>
			</div>
			<Tabs defaultValue="actions" className="gap-3">
				<TabsList>
					<TabsTrigger value="actions">
						Actions taken {standing.actions.length}
						{standing.more ? '+' : ''}
					</TabsTrigger>
					<TabsTrigger value="appeals">Appeals {appeals.length}</TabsTrigger>
				</TabsList>
				<TabsContent value="actions" className="grid gap-3">
					{standing.actions.length === 0 ? (
						<p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
							No actions. Admins haven’t taken down anything of yours or suspended you.
						</p>
					) : (
						<>
							{standing.actions.map((action, index) => (
								<ActionRow
									key={action.decisionId}
									action={action}
									publisherId={publisherId}
									canAppeal={standing.canAppeal}
									initiallyOpen={index === 0 && action.inForce}
								/>
							))}
							{standing.more ? (
								<p className="text-center text-xs text-muted-foreground">
									Showing the most recent, and any still in force. Older actions are over.
								</p>
							) : null}
						</>
					)}
				</TabsContent>
				<TabsContent value="appeals" className="grid gap-3">
					{appeals.length === 0 ? (
						<p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
							No appeals. You can appeal an action from Actions taken, once, while it holds.
						</p>
					) : (
						appeals.map((action) => (
							<div key={action.decisionId} className="grid gap-3 rounded-lg border p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<p className="min-w-0 font-medium">
										{titleOf(action)}
										<span className="block truncate text-sm font-normal text-muted-foreground">
											{action.subject}
										</span>
									</p>
									<AppealBadge status={action.appeal!.status} />
								</div>
								<AppealOutcome action={action} />
							</div>
						))
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}

function ActionRow({
	action,
	publisherId,
	canAppeal,
	initiallyOpen
}: {
	action: Action;
	publisherId: Id<'publishers'>;
	canAppeal: boolean;
	initiallyOpen: boolean;
}) {
	const [open, setOpen] = useState(initiallyOpen);
	const panelId = `action-${action.decisionId}`;
	return (
		<div className="rounded-lg border">
			<button
				type="button"
				aria-expanded={open}
				aria-controls={panelId}
				onClick={() => setOpen(!open)}
				className="flex w-full items-center gap-3 p-4 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<span className="min-w-0 flex-1">
					<span className="block font-medium">{titleOf(action)}</span>
					<span className="block truncate text-sm text-muted-foreground">
						{[
							action.reason,
							formatDay(action.decidedAt),
							action.kind === 'takedown' ? action.subject : null
						]
							.filter(Boolean)
							.join(' · ')}
					</span>
				</span>
				{action.appeal ? (
					<AppealBadge status={action.appeal.status} />
				) : action.inForce ? (
					<Badge variant="outline" className="text-destructive">
						{action.kind === 'takedown' ? 'Taken down' : 'Suspended'}
					</Badge>
				) : (
					<Badge variant="outline">Over</Badge>
				)}
				<ChevronDownIcon
					className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')}
				/>
			</button>
			{open ? (
				<div id={panelId} className="grid gap-4 border-t p-4 text-sm">
					{action.reason ? (
						<div>
							<h3 className="text-xs font-medium text-muted-foreground">Why</h3>
							<p>{action.reason}</p>
						</div>
					) : null}
					<div>
						<h3 className="text-xs font-medium text-muted-foreground">What it means</h3>
						<ul className="list-disc space-y-1 ps-5">
							{effects(action).map((line) => (
								<li key={line}>{line}</li>
							))}
						</ul>
					</div>
					{action.appeal ? (
						<AppealOutcome action={action} />
					) : action.inForce ? (
						canAppeal ? (
							<AppealForm action={action} publisherId={publisherId} />
						) : (
							<p className="text-muted-foreground">Only an owner or admin can appeal it.</p>
						)
					) : null}
				</div>
			) : null}
		</div>
	);
}

function AppealForm({ action, publisherId }: { action: Action; publisherId: Id<'publishers'> }) {
	const appeal = useMutation(api.appeals.appeal);
	const [message, setMessage] = useState('');
	const [sending, setSending] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const id = `appeal-${action.decisionId}`;
	const tooLong = message.length > maxAppealLength;
	return (
		<form
			className="grid gap-2"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!message.trim() || tooLong) return;
				setSending(true);
				setProblem(null);
				try {
					await appeal({ publisherId, decisionId: action.decisionId, message });
				} catch (error) {
					const code =
						error instanceof ConvexError ? (error.data as { code?: string }).code : undefined;
					setProblem(
						code === 'WRONG_STATUS'
							? 'This was already resolved, so there’s nothing to appeal.'
							: code === 'ALREADY_APPEALED'
								? 'This was already appealed.'
								: 'That didn’t go through. Try again.'
					);
				} finally {
					setSending(false);
				}
			}}
		>
			<Label htmlFor={id}>Why should we look again?</Label>
			<Textarea
				id={id}
				rows={4}
				placeholder="What did the decision get wrong? Links or details help."
				value={message}
				onChange={(event) => setMessage(event.target.value)}
				aria-describedby={`${id}-hint`}
			/>
			<p id={`${id}-hint`} className="flex justify-between gap-3 text-xs text-muted-foreground">
				<span>You can appeal once. An admin reads it, usually within two days.</span>
				<span className={tooLong ? 'text-destructive' : 'tabular-nums'}>
					{message.length}/{maxAppealLength}
				</span>
			</p>
			{problem ? (
				<p role="alert" className="text-destructive">
					{problem}
				</p>
			) : null}
			<Button
				type="submit"
				className="justify-self-start"
				disabled={sending || !message.trim() || tooLong}
				focusableWhenDisabled
			>
				<SendIcon />
				{sending ? 'Sending…' : 'Send appeal'}
			</Button>
		</form>
	);
}

function AppealOutcome({ action }: { action: Action }) {
	const appeal = action.appeal!;
	return (
		<div className="grid gap-3 text-sm">
			{appeal.status === 'waiting' ? (
				<p className="flex gap-2">
					<HourglassIcon className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
					<span>
						Appeal sent {formatDay(appeal.sentAt)}. An admin usually decides within two days; you’ll
						see it here.
					</span>
				</p>
			) : appeal.status === 'upheld' ? (
				<div className="flex gap-2">
					<ScaleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<div className="grid gap-1">
						<p className="font-medium">
							The decision stands{appeal.decidedAt ? ` (${formatDay(appeal.decidedAt)})` : ''}
						</p>
						{appeal.reply ? (
							<p className="whitespace-pre-line text-muted-foreground">{appeal.reply}</p>
						) : null}
					</div>
				</div>
			) : (
				<p className="flex gap-2">
					<CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
					<span>
						Reversed{appeal.decidedAt ? ` on ${formatDay(appeal.decidedAt)}` : ''}:{' '}
						{action.kind === 'takedown'
							? 'the promotion is back in inboxes and on your brand page.'
							: 'you can publish again.'}
					</span>
				</p>
			)}
			<blockquote className="border-s-2 ps-3 text-muted-foreground">
				<p className="text-xs font-medium">Your appeal</p>
				<p className="whitespace-pre-line">{appeal.message}</p>
			</blockquote>
		</div>
	);
}

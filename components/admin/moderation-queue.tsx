'use client';

// The moderation queue (issue 64), from the chosen design (15, option 3): one item at a time.
// The promotion fills the page as subscribers will see it, and a panel beside it says why it's
// here and holds the two decisions. Deciding moves on to the next item, and Undo puts the last
// decision back where that is still possible. On phones the panel sits above the promotion.
import { useMutation, useQuery } from 'convex/react';
import {
	BadgeCheckIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CircleCheckIcon,
	FlagIcon,
	PencilLineIcon,
	ScaleIcon,
	SendIcon,
	TriangleAlertIcon,
	UndoIcon,
	XIcon,
	type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import type { FunctionReturnType } from 'convex/server';
import { takeDownConsequences } from '@/components/admin/admin-promotion';
import { ReasonDialog, type Confirmation } from '@/components/admin/reason-dialog';
import { PromotionFrame } from '@/components/promotion-frame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { frameSource, useLinkWindow } from '@/components/use-content-link';
import { api } from '@/convex/_generated/api';
import { maxAppealReplyLength } from '@/convex/lib/appeals';
import type { Id } from '@/convex/_generated/dataModel';
import { formatReceived } from '@/lib/inbox';
import { atLabel } from '@/lib/rate-limits';
import { cn } from '@/lib/utils';
import { useReverifiedMutation } from '@/components/admin/use-reverified-mutation';

type Item = FunctionReturnType<typeof api.admin.queue>[number];
type Kind = Item['kind'];

const kinds: Record<
	Kind,
	{ label: string; icon: LucideIcon; tone: string; approve: string; reject: string; after: string }
> = {
	held: {
		label: 'Waiting to send',
		icon: SendIcon,
		tone: 'text-sky-700 dark:text-sky-400',
		approve: 'Approve send',
		reject: 'Reject',
		after: 'Approving sends it now, or at its scheduled time.'
	},
	update: {
		label: 'Update to a sent promotion',
		icon: PencilLineIcon,
		tone: 'text-sky-700 dark:text-sky-400',
		approve: 'Approve update',
		reject: 'Reject',
		after: 'Approving changes it at once in every inbox that has it. That can’t be undone.'
	},
	reported: {
		label: 'Reported',
		icon: FlagIcon,
		tone: 'text-destructive',
		approve: 'Keep it',
		reject: 'Take down',
		after: 'Keeping it leaves it in inboxes; the reports leave the queue.'
	},
	flagged: {
		label: 'Flagged by checks',
		icon: TriangleAlertIcon,
		tone: 'text-amber-700 dark:text-amber-400',
		approve: 'Looks fine',
		reject: 'Take down',
		after: 'It stays in inboxes and leaves the queue.'
	},
	verification: {
		label: 'Verification request',
		icon: BadgeCheckIcon,
		tone: 'text-sky-700 dark:text-sky-400',
		approve: 'Verify',
		reject: 'Decline',
		after: 'Verifying lets their sends go out without review, and readers see the mark.'
	},
	appeal: {
		label: 'Appeal',
		icon: ScaleIcon,
		tone: 'text-violet-700 dark:text-violet-400',
		approve: 'Uphold the decision',
		reject: 'Reverse it',
		after: 'Upholding keeps the decision, with your reply; reversing restores it.'
	}
};

const keyOf = (item: Item) =>
	`${item.kind}-${item.appeal?.appealId ?? item.revisionId ?? item.campaignId ?? item.promotionId ?? item.publisherId}`;

/** The last decision, and how to undo it, where that is possible. */
type Decision = { label: string; undo?: () => Promise<unknown> };

export function ModerationQueue() {
	const items = useQuery(api.admin.queue);
	const [position, setPosition] = useState(0);
	const [last, setLast] = useState<Decision | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
	const [busy, setBusy] = useState(false);

	const approveSend = useMutation(api.admin.approveSend);
	const rejectSend = useMutation(api.admin.rejectSend);
	const approveUpdate = useMutation(api.admin.approveUpdate);
	const rejectUpdate = useMutation(api.admin.rejectUpdate);
	const reopenSend = useMutation(api.admin.reopenSend);
	const keep = useMutation(api.admin.keep);
	const undoKeep = useMutation(api.admin.undoKeep);
	const takeDown = useReverifiedMutation(api.admin.takeDown);
	const restore = useReverifiedMutation(api.admin.restore);
	const verify = useReverifiedMutation(api.admin.verify);
	const declineVerification = useReverifiedMutation(api.admin.declineVerification);
	const upholdAppeal = useReverifiedMutation(api.admin.upholdAppeal);
	const reverseAppeal = useReverifiedMutation(api.admin.reverseAppeal);
	const [reply, setReply] = useState<{ key: string; text: string } | null>(null);

	if (items === undefined) {
		return (
			<div className="grid gap-3 p-6" aria-busy="true">
				<output className="sr-only">Loading the queue…</output>
				<Skeleton className="h-6 w-40" />
				<Skeleton className="h-40 w-full" />
			</div>
		);
	}

	const total = items.length;
	// A decision takes the item out, so the same position shows the next one.
	const index = Math.min(position, Math.max(total - 1, 0));
	const item = items[index];

	const run = async (work: () => Promise<unknown>, decision?: Decision) => {
		setBusy(true);
		setProblem(null);
		try {
			await work();
			if (decision) setLast(decision);
		} catch {
			setProblem('That didn’t go through. Try again.');
		} finally {
			setBusy(false);
		}
	};

	const undo = async () => {
		if (!last?.undo) return;
		setBusy(true);
		setProblem(null);
		try {
			await last.undo();
		} catch {
			// Most often a send that has already started going out.
			setProblem('That can’t be undone any more: it has already gone ahead.');
		} finally {
			setLast(null);
			setBusy(false);
		}
	};

	const approve = (item: Item) =>
		item.kind === 'appeal'
			? setReply({ key: keyOf(item), text: '' })
			: item.kind === 'verification'
				? run(() => verify({ publisherId: item.publisherId }))
				: item.kind === 'held'
					? run(() => approveSend({ campaignId: item.campaignId! }), {
							label: `Approved “${item.title}”`,
							undo: () => reopenSend({ campaignId: item.campaignId! })
						})
					: item.kind === 'update'
						? run(
								() => approveUpdate({ campaignId: item.campaignId!, revisionId: item.revisionId! }),
								{ label: `Approved the update to “${item.title}”` }
							)
						: run(() => keep({ promotionId: item.promotionId! }), {
								label: `Kept “${item.title}”`,
								undo: () => undoKeep({ promotionId: item.promotionId! })
							});

	const reject = (item: Item) =>
		item.kind === 'appeal'
			? run(() => reverseAppeal({ appealId: item.appeal!.appealId }), undefined)
			: setConfirmation(
					item.kind === 'verification'
						? {
								key: `decline-verification-${item.publisherId}`,
								title: `Decline ${item.publisher}’s request?`,
								description: 'This is what happens:',
								consequences: [
									'They stay unverified, so their sends keep waiting for review.',
									'They see your reason in the studio, never your note, and can ask again.'
								],
								confirmLabel: 'Decline',
								confirm: (reason, note) =>
									declineVerification({ publisherId: item.publisherId, reason, note }).then(() =>
										setLast(null)
									)
							}
						: item.kind === 'update'
							? {
									key: `reject-update-${item.revisionId}`,
									title: 'Reject this update?',
									description: `“${item.title}” from ${item.publisher}. This is what happens:`,
									consequences: [
										'Followers keep the version they have.',
										'The publisher sees your reason in the studio, never your note, and can change it and try again.'
									],
									confirmLabel: 'Reject',
									confirm: (reason, note) =>
										rejectUpdate({
											campaignId: item.campaignId!,
											revisionId: item.revisionId!,
											reason,
											note
										}).then(() => setLast({ label: `Rejected the update to “${item.title}”` }))
								}
							: item.kind === 'held'
								? {
										key: `reject-${item.campaignId}`,
										title: 'Reject this send?',
										description: `“${item.title}” from ${item.publisher}. This is what happens:`,
										consequences: [
											'It never goes out.',
											'The publisher sees your reason in the studio, never your note, and can change it and send again.'
										],
										confirmLabel: 'Reject',
										confirm: (reason, note) =>
											rejectSend({ campaignId: item.campaignId!, reason, note }).then(() =>
												setLast({
													label: `Rejected “${item.title}”`,
													undo: () => reopenSend({ campaignId: item.campaignId! })
												})
											)
									}
								: {
										key: `take-down-${item.promotionId}`,
										title: `Take down “${item.title}”?`,
										description: `From ${item.publisher}. This is what happens:`,
										consequences: takeDownConsequences,
										confirmLabel: 'Take down',
										confirm: (reason, note) =>
											takeDown({ promotionId: item.promotionId!, reason, note }).then(() =>
												setLast({
													label: `Took down “${item.title}”`,
													undo: () => restore({ promotionId: item.promotionId! })
												})
											)
									}
				);

	return (
		<>
			<div className="flex h-full min-h-0 flex-col">
				{last || problem ? (
					<div className="flex flex-wrap items-center gap-3 border-b px-4 py-2 text-sm md:px-6">
						{problem ? (
							<p role="alert" className="text-destructive">
								{problem}
							</p>
						) : (
							<output className="text-muted-foreground">{last?.label}.</output>
						)}
						{last?.undo ? (
							<Button size="sm" variant="outline" disabled={busy} onClick={undo}>
								<UndoIcon />
								Undo
							</Button>
						) : null}
					</div>
				) : null}
				{!item ? (
					<div className="p-6">
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<CircleCheckIcon />
								</EmptyMedia>
								<EmptyTitle>Nothing to look at</EmptyTitle>
								<EmptyDescription>
									Sends from publishers who aren’t verified, reported promotions, promotions the
									checks flagged, requests to be verified and appeals show up here.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					</div>
				) : (
					<div className="flex min-h-0 flex-1 flex-col md:flex-row">
						<aside
							aria-label="Review"
							className="flex shrink-0 flex-col gap-4 border-b p-4 md:w-80 md:overflow-y-auto md:border-e md:border-b-0 md:p-6"
						>
							<div className="flex items-center justify-between text-sm text-muted-foreground">
								<span>
									<span className="font-medium text-foreground tabular-nums">{index + 1}</span> of{' '}
									<span className="tabular-nums">{total}</span> to look at
								</span>
								<div className="flex gap-1">
									<Button
										size="icon-sm"
										variant="ghost"
										aria-label="Previous"
										disabled={index === 0}
										onClick={() => setPosition(index - 1)}
									>
										<ChevronLeftIcon />
									</Button>
									<Button
										size="icon-sm"
										variant="ghost"
										aria-label="Skip to the next"
										disabled={index === total - 1}
										onClick={() => setPosition(index + 1)}
									>
										<ChevronRightIcon />
									</Button>
								</div>
							</div>
							<KindBadge kind={item.kind} />
							<div className="min-w-0">
								<h2 className="leading-snug font-semibold">{item.title}</h2>
								<p className="text-sm text-muted-foreground">
									{item.publisher} · {formatReceived(item.since)}
								</p>
							</div>
							<dl className="grid gap-3 text-sm">
								<div>
									<dt className="text-xs font-medium text-muted-foreground">Why it’s here</dt>
									{item.why.map((line) => (
										<dd key={line}>{line}</dd>
									))}
								</div>
								{item.send ? (
									<div>
										<dt className="text-xs font-medium text-muted-foreground">If you approve</dt>
										<dd>
											{item.send.followers.toLocaleString('en-US')}{' '}
											{item.send.followers === 1 ? 'follower' : 'followers'} ·{' '}
											{item.send.scheduledFor
												? `Scheduled for ${atLabel(item.send.scheduledFor)}, or straight away once that has passed`
												: 'Straight away'}
										</dd>
									</div>
								) : null}
								{item.appeal ? (
									<>
										<div>
											<dt className="text-xs font-medium text-muted-foreground">The decision</dt>
											<dd>
												{item.appeal.kind === 'takedown' ? 'Taken down' : 'Suspended'}
												{item.appeal.reason ? `: ${item.appeal.reason}` : ''}, by{' '}
												{item.appeal.decidedBy} {formatReceived(item.appeal.decidedAt)}
											</dd>
										</div>
										{item.appeal.note ? (
											<div>
												<dt className="text-xs font-medium text-muted-foreground">
													Their note (admins only)
												</dt>
												<dd className="text-muted-foreground">{item.appeal.note}</dd>
											</div>
										) : null}
										<div>
											<dt className="text-xs font-medium text-muted-foreground">The appeal</dt>
											<dd className="break-words whitespace-pre-line">{item.appeal.message}</dd>
										</div>
									</>
								) : null}
								{item.verification ? (
									<>
										<div>
											<dt className="text-xs font-medium text-muted-foreground">Website</dt>
											<dd className="break-words">
												{item.verification.website ?? item.verification.domain}
											</dd>
										</div>
										<div>
											<dt className="text-xs font-medium text-muted-foreground">Proof</dt>
											<dd>
												{item.verification.foundBy === 'dns' ? 'TXT record' : 'Meta tag'} found{' '}
												{formatReceived(item.verification.foundAt)}
											</dd>
										</div>
										<div>
											<dt className="text-xs font-medium text-muted-foreground">Their history</dt>
											<dd>
												{item.verification.approvedAt
													? `Approved ${formatReceived(item.verification.approvedAt)} · `
													: ''}
												{item.verification.sent}{' '}
												{item.verification.sent === 1 ? 'promotion' : 'promotions'} sent
											</dd>
										</div>
									</>
								) : null}
							</dl>
							{item.appeal?.ownDecision ? (
								<p className="rounded-md border p-3 text-sm text-muted-foreground">
									You made this decision, so another admin decides its appeal.
								</p>
							) : reply?.key === keyOf(item) ? (
								<form
									className="grid gap-2"
									onSubmit={(event) => {
										event.preventDefault();
										const text = reply.text.trim();
										if (!text) return;
										void run(() =>
											upholdAppeal({ appealId: item.appeal!.appealId, reply: text }).then(() =>
												setReply(null)
											)
										);
									}}
								>
									<Label htmlFor="appeal-reply">Reply to {item.publisher}</Label>
									<Textarea
										id="appeal-reply"
										rows={3}
										maxLength={maxAppealReplyLength}
										value={reply.text}
										onChange={(event) => setReply({ ...reply, text: event.target.value })}
										placeholder="Why the decision stands. They see this."
									/>
									<div className="flex gap-2">
										<Button type="submit" disabled={busy || !reply.text.trim()}>
											Uphold
										</Button>
										<Button type="button" variant="ghost" onClick={() => setReply(null)}>
											Back
										</Button>
									</div>
								</form>
							) : (
								<div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
									<Button disabled={busy} onClick={() => approve(item)}>
										<CheckIcon />
										{kinds[item.kind].approve}
									</Button>
									<Button variant="outline" disabled={busy} onClick={() => reject(item)}>
										<XIcon />
										{kinds[item.kind].reject}
									</Button>
									{(item.kind === 'held' || item.kind === 'update') && !item.verified ? (
										<Button
											variant="ghost"
											disabled={busy}
											onClick={() => run(() => verify({ publisherId: item.publisherId }))}
										>
											<BadgeCheckIcon />
											Verify {item.publisher}
										</Button>
									) : null}
								</div>
							)}
							<p className="text-xs text-muted-foreground">
								{kinds[item.kind].after}
								{item.kind === 'held' && !item.verified
									? ' Verifying lets their later sends go out without review.'
									: ''}
							</p>
						</aside>
						{item.kind === 'appeal' && item.appeal?.kind === 'suspension' ? (
							<section
								aria-label="What the suspension means"
								className="flex-1 bg-muted p-4 text-sm text-muted-foreground md:p-6"
							>
								<div className="max-w-prose rounded-lg border bg-background p-4">
									<p className="font-medium text-foreground">{item.publisher} is suspended</p>
									<ul className="mt-2 list-disc space-y-1 ps-5">
										<li>They can’t publish or schedule while it lasts.</li>
										<li>Reversing reinstates them, as Reinstate on Publishers does.</li>
									</ul>
								</div>
							</section>
						) : item.kind === 'verification' ? (
							<section
								aria-label="What verifying means"
								className="flex-1 bg-muted p-4 text-sm text-muted-foreground md:p-6"
							>
								<div className="max-w-prose rounded-lg border bg-background p-4">
									<p className="font-medium text-foreground">Before you verify</p>
									<ul className="mt-2 list-disc space-y-1 ps-5">
										<li>
											The proof shows they control {item.verification?.domain}. Check that the
											website is really {item.publisher}, and not a lookalike.
										</li>
										<li>Their sends will go out without waiting for review.</li>
										<li>Readers will see the Verified mark beside their name.</li>
									</ul>
								</div>
							</section>
						) : (
							<section aria-label="Promotion" className="min-h-96 flex-1 bg-muted p-4">
								<div className="h-full overflow-hidden rounded-lg border shadow-xs">
									<QueueFrame key={keyOf(item)} item={item} />
								</div>
							</section>
						)}
					</div>
				)}
			</div>
			<ReasonDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
		</>
	);
}

/**
 * A live promotion loads from the content origin, as subscribers see it (issue 62). A held send
 * isn't the promotion's current revision yet, so it renders in place.
 */
function QueueFrame({ item }: { item: Item }) {
	// A held send or update isn't current yet, and a taken-down promotion isn't served: both render in place.
	const live = item.kind !== 'held' && item.kind !== 'update' && item.kind !== 'appeal';
	const linkWindow = useLinkWindow(item.promotionId ?? item.publisherId);
	const link = useQuery(
		api.admin.contentLink,
		live ? { promotionId: item.promotionId as Id<'promotions'>, window: linkWindow } : 'skip'
	);
	return (
		<PromotionFrame
			promotion={{ html: item.html ?? '', css: item.css ?? '' }}
			title={`Promotion from ${item.publisher}: ${item.title}`}
			{...(live ? frameSource(link) : {})}
		/>
	);
}

function KindBadge({ kind }: { kind: Kind }) {
	const { icon: Icon, label, tone } = kinds[kind];
	return (
		<Badge variant="outline" className={cn('gap-1 self-start', tone)}>
			<Icon />
			{label}
		</Badge>
	);
}

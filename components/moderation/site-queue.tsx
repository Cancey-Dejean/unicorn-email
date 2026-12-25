'use client';

// What Unicorn Email decides for all brands (issue 64), in the Moderator inbox (design 38): serious
// reports, cases that left their brand, flagged promotions and held sends, and for site admins
// verification and appeals. Deciding moves on to the next item, and Undo puts the last decision
// back where that is still possible. Closed holds what has been settled, by anyone.
import { useMutation, useQuery } from 'convex/react';
import {
	BadgeCheckIcon,
	CheckIcon,
	ExternalLinkIcon,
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
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { PromotionView } from '@/components/promotion-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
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
import { AllClear, Quote, ReportList, ReportRow, type Show } from './report-list';

type Item = FunctionReturnType<typeof api.admin.queue>[number];
type Kind = Item['kind'];
type Settled = FunctionReturnType<typeof api.moderation.settled>[number];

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

export function SiteQueue({ superAdmin }: { superAdmin: boolean }) {
	const items = useQuery(api.admin.queue);
	const settled = useQuery(api.moderation.settled);
	const [show, setShow] = useState<Show>('open');
	const [chosen, setChosen] = useState<string | null>(null);
	const [reading, setReading] = useState(false);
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

	const open = show === 'closed' ? [] : (items ?? []);
	const closed = show === 'open' ? [] : (settled ?? []);
	const closedItem = closed.find((c) => c.key === chosen) ?? (open.length ? undefined : closed[0]);
	// A decision takes the item out, and the next one opens.
	const item = closedItem ? undefined : (open.find((i) => keyOf(i) === chosen) ?? open[0]);
	const choose = (key: string) => {
		setChosen(key);
		setReading(true);
	};

	/** Shows what was done, with Undo. On phones it goes back to the list. */
	const decided = (decision: Decision | null) => {
		setLast(decision);
		setReading(false);
	};
	const run = async (work: () => Promise<unknown>, decision?: Decision) => {
		setBusy(true);
		setProblem(null);
		try {
			await work();
			if (decision) decided(decision);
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
				? run(() => verify({ publisherId: item.publisherId }), {
						label: `Verified ${item.publisher}`
					})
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
			? run(() => reverseAppeal({ appealId: item.appeal!.appealId }), {
					label: `Reversed the decision about ${item.title}`
				})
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
										decided(null)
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
										}).then(() => decided({ label: `Rejected the update to “${item.title}”` }))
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
												decided({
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
												decided({
													label: `Took down “${item.title}”`,
													undo: () => restore({ promotionId: item.promotionId! })
												})
											)
									}
				);

	return (
		<>
			<div className="flex min-h-0 flex-1 flex-col">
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
				<ReportList
					show={show}
					onShow={(next) => {
						setShow(next);
						setChosen(null);
					}}
					waiting={settled && items?.length}
					empty={open.length + closed.length === 0}
					reading={reading}
					onBack={() => setReading(false)}
					rows={
						<>
							{open.map((i) => (
								<ReportRow key={keyOf(i)} current={i === item} onClick={() => choose(keyOf(i))}>
									<RowTop publisher={i.publisher} at={i.since} title={i.title} />
									<span className="flex flex-wrap gap-1.5">
										<KindBadge kind={i.kind} />
										{i.fromBrand ? <Badge variant="secondary">From the brand</Badge> : null}
									</span>
								</ReportRow>
							))}
							{closed.map((c) => (
								<ReportRow key={c.key} current={c === closedItem} onClick={() => choose(c.key)}>
									<RowTop publisher={c.publisher} at={c.at} title={c.title} />
									<Badge variant="secondary">{outcomes[c.action] ?? 'Decided'}</Badge>
								</ReportRow>
							))}
						</>
					}
				>
					{closedItem ? (
						<SettledDetail
							key={closedItem.key}
							item={closedItem}
							busy={busy}
							onRestore={() =>
								run(() => restore({ promotionId: closedItem.promotionId! }), {
									label: `Put back “${closedItem.title}”`
								})
							}
						/>
					) : item ? (
						<>
							<header className="grid justify-items-start gap-3">
								<KindBadge kind={item.kind} />
								<div className="flex items-center gap-3">
									<PublisherAvatar name={item.publisher} className="size-10" />
									<div className="min-w-0">
										<h2 className="text-lg leading-snug font-semibold wrap-anywhere">
											{item.title}
										</h2>
										<p className="text-sm text-muted-foreground">
											{item.publisher} · {formatReceived(item.since)}
										</p>
									</div>
								</div>
								{item.html === undefined ? null : (
									<SeePromotion key={keyOf(item)} title={item.title} publisher={item.publisher}>
										<QueueFrame item={item} />
									</SeePromotion>
								)}
							</header>
							<dl className="grid gap-4 text-sm [&_dt]:mb-1">
								<div>
									<dt className="text-xs font-medium text-muted-foreground">Why it’s here</dt>
									{item.why.map((line) => (
										<dd key={line}>{line}</dd>
									))}
									{item.fromBrand ? <dd>{item.fromBrand.why}</dd> : null}
								</div>
								{item.fromBrand?.wrote ? (
									<div>
										<dt className="text-xs font-medium text-muted-foreground">
											What the brand wrote · {item.fromBrand.wrote.by},{' '}
											{formatReceived(item.fromBrand.wrote.at)}
										</dt>
										<dd>
											<Quote>{item.fromBrand.wrote.text}</Quote>
										</dd>
									</div>
								) : null}
								{item.notes ? (
									<div>
										<dt className="text-xs font-medium text-muted-foreground">
											What readers wrote · only Unicorn Email sees this
										</dt>
										{item.notes.map((note, i) => (
											<dd key={i} className="mb-2 last:mb-0">
												<Quote>{note}</Quote>
											</dd>
										))}
									</div>
								) : null}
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
								<div className="flex flex-wrap gap-2 border-t pt-6">
									<Button disabled={busy} onClick={() => approve(item)}>
										<CheckIcon />
										{kinds[item.kind].approve}
									</Button>
									<Button variant="outline" disabled={busy} onClick={() => reject(item)}>
										<XIcon />
										{kinds[item.kind].reject}
									</Button>
									{superAdmin &&
									(item.kind === 'held' || item.kind === 'update') &&
									!item.verified ? (
										<Button
											variant="ghost"
											disabled={busy}
											onClick={() =>
												run(() => verify({ publisherId: item.publisherId }), {
													label: `Verified ${item.publisher}`
												})
											}
										>
											<BadgeCheckIcon />
											Verify {item.publisher}
										</Button>
									) : null}
								</div>
							)}
							<p className="text-xs text-muted-foreground">
								{kinds[item.kind].after}
								{superAdmin && item.kind === 'held' && !item.verified
									? ' Verifying lets their later sends go out without review.'
									: ''}
							</p>
							{item.kind === 'appeal' && item.appeal?.kind === 'suspension' ? (
								<Aside title={`${item.publisher} is suspended`}>
									<li>They can’t publish or schedule while it lasts.</li>
									<li>Reversing reinstates them, as Reinstate on Publishers does.</li>
								</Aside>
							) : item.kind === 'verification' ? (
								<Aside title="Before you verify">
									<li>
										The proof shows they control {item.verification?.domain}. Check that the website
										is really {item.publisher}, and not a lookalike.
									</li>
									<li>Their sends will go out without waiting for review.</li>
									<li>Readers will see the Verified mark beside their name.</li>
								</Aside>
							) : null}
						</>
					) : (
						<AllClear>
							{superAdmin
								? 'Reports from readers of every brand, sends to review, requests to be verified and appeals show up here.'
								: 'Reports from readers of every brand, and sends to review, show up here.'}
						</AllClear>
					)}
				</ReportList>
			</div>
			<ReasonDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
		</>
	);
}

/** What happened to something settled. */
const outcomes: Partial<Record<Settled['action'], string>> = {
	'promotion.kept': 'Kept',
	'promotion.removed': 'Taken down',
	'promotion.restored': 'Put back',
	'send.approved': 'Send approved',
	'send.rejected': 'Send rejected',
	'update.approved': 'Update approved',
	'update.rejected': 'Update rejected',
	'case.closed': 'Closed by the brand'
};

function RowTop({ publisher, at, title }: { publisher: string; at: number; title: string }) {
	return (
		<>
			<span className="flex w-full items-center justify-between gap-2 text-xs text-muted-foreground">
				<span className="truncate">{publisher}</span>
				<span className="shrink-0">{formatReceived(at)}</span>
			</span>
			<span className="w-full truncate text-sm font-medium">{title}</span>
		</>
	);
}

function Aside({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<div className="rounded-lg border p-4 text-sm text-muted-foreground">
			<p className="font-medium text-foreground">{title}</p>
			<ul className="mt-2 list-disc space-y-1 ps-5">{children}</ul>
		</div>
	);
}

function SettledDetail({
	item,
	busy,
	onRestore
}: {
	item: Settled;
	busy: boolean;
	onRestore: () => void;
}) {
	return (
		<>
			<header className="grid justify-items-start gap-3">
				<Badge variant="secondary">{outcomes[item.action] ?? 'Decided'}</Badge>
				<div className="flex items-center gap-3">
					<PublisherAvatar name={item.publisher} className="size-10" />
					<div className="min-w-0">
						<h2 className="text-lg leading-snug font-semibold wrap-anywhere">{item.title}</h2>
						<p className="text-sm text-muted-foreground">
							{item.publisher} · {formatReceived(item.at)}
						</p>
					</div>
				</div>
				{item.promotionId ? (
					<SeePromotion title={item.title} publisher={item.publisher}>
						<SettledFrame promotionId={item.promotionId} />
					</SeePromotion>
				) : null}
			</header>
			<dl className="grid gap-4 text-sm [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:font-medium [&_dt]:text-muted-foreground">
				<div>
					<dt>By</dt>
					<dd>{item.by}</dd>
				</div>
				{item.reason ? (
					<div>
						<dt>Reason</dt>
						<dd>{item.reason}</dd>
					</div>
				) : null}
				{item.note ? (
					<div>
						<dt>
							{item.action === 'case.closed'
								? 'What the brand wrote'
								: 'Note · only Unicorn Email sees this'}
						</dt>
						<dd>
							<Quote>{item.note}</Quote>
						</dd>
					</div>
				) : null}
			</dl>
			{item.canRestore ? (
				<div className="border-t pt-6">
					<Button variant="outline" disabled={busy} onClick={onRestore}>
						<UndoIcon />
						Put it back
					</Button>
				</div>
			) : null}
		</>
	);
}

/** The promotion, a click away from what's said about it. */
function SeePromotion({
	title,
	publisher,
	children
}: {
	title: string;
	publisher: string;
	children: React.ReactNode;
}) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button size="sm" variant="outline" onClick={() => setOpen(true)}>
				<ExternalLinkIcon />
				See the promotion
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="grid h-[min(48rem,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl">
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						<DialogDescription>From {publisher}, as subscribers see it.</DialogDescription>
					</DialogHeader>
					<div className="min-h-0 overflow-hidden rounded-lg border">{children}</div>
					<DialogFooter showCloseButton />
				</DialogContent>
			</Dialog>
		</>
	);
}

/** A published promotion as subscribers get it: from the content origin, components running. */
function LiveFrame({
	promotionId,
	promotion,
	title
}: {
	promotionId: Id<'promotions'>;
	promotion: { html: string; css: string };
	title: string;
}) {
	const window = useLinkWindow(promotionId);
	const link = useQuery(api.admin.contentLink, { promotionId, window });
	const interactive = useQuery(api.admin.interactiveLink, { promotionId, window });
	return (
		<PromotionView
			promotion={promotion}
			title={title}
			frame={frameSource(link)}
			interactive={interactive}
		/>
	);
}

/**
 * A held send or update isn't the promotion's current revision yet, and a promotion that was taken
 * down isn't served: both render in place.
 */
function QueueFrame({ item }: { item: Item }) {
	const promotion = { html: item.html ?? '', css: item.css ?? '' };
	const title = `Promotion from ${item.publisher}: ${item.title}`;
	return item.promotionId && (item.kind === 'reported' || item.kind === 'flagged') ? (
		<LiveFrame promotionId={item.promotionId} promotion={promotion} title={title} />
	) : (
		<PromotionView promotion={promotion} title={title} frame={{ src: null }} interactive={null} />
	);
}

function SettledFrame({ promotionId }: { promotionId: Id<'promotions'> }) {
	const promotion = useQuery(api.admin.promotion, { promotionId });
	if (promotion === undefined) return <Skeleton className="size-full rounded-none" />;
	if (promotion === null) {
		return <p className="p-4 text-sm text-muted-foreground">It never went out.</p>;
	}
	return (
		<LiveFrame
			promotionId={promotionId}
			promotion={promotion}
			title={`Promotion from ${promotion.publisher}: ${promotion.title}`}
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

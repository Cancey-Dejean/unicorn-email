'use client';

// The admin's home, from the chosen design (09, option 2, "One publisher at a time"):
// publishers down the left, waiting ones first; the chosen one beside it with its one action,
// what it publishes and its history. Below md the list and the publisher take turns.
import { useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ArrowLeftIcon, StoreIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { StateMessage } from '@/components/inbox/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { formatReports } from '@/lib/admin';
import { formatReceived } from '@/lib/inbox';
import { cn } from '@/lib/utils';
import { AdminBadge, adminStatusInfo } from './admin-badge';
import { PromotionAction, PromotionSheet } from './admin-promotion';
import { ReasonDialog, type Confirmation } from './reason-dialog';

const noPublishers = {
	icon: StoreIcon,
	title: 'No publishers yet',
	description: 'Publisher applications to approve show up here.'
};

/** What suspending does, spelled out in the confirmation. */
const suspendConsequences = [
	'They can no longer publish, and anything scheduled is cancelled.',
	'Promotions already delivered stay in inboxes.',
	'Their followers are kept, and you can reinstate them later.'
];

/** When a publisher entered its status, after "Since" or "Applied": "today", "yesterday", "Oct 2". */
function formatDay(at: number, now = Date.now()) {
	const startOfToday = new Date(now).setHours(0, 0, 0, 0);
	if (at >= startOfToday) return 'today';
	return formatReceived(at, now).replace('Yesterday', 'yesterday');
}

const auditVerbs = {
	'publisher.approved': 'approved',
	'publisher.suspended': 'suspended',
	'publisher.reinstated': 'reinstated',
	'promotion.removed': 'took down',
	'promotion.restored': 'restored'
} as const;

export function AdminPublishers() {
	const publishers = useQuery(api.admin.publishers);
	const [selectedId, setSelectedId] = useState<Id<'publishers'> | null>(null);
	// Phones show the list first, then the publisher that was tapped.
	const [picked, setPicked] = useState(false);

	if (publishers?.length === 0) return <StateMessage words={noPublishers} />;

	const selected =
		publishers?.find((p) => p._id === selectedId)?._id ?? publishers?.[0]?._id ?? null;
	const sections = publishers
		? [
				{ label: 'Waiting for approval', items: publishers.filter((p) => p.status === 'pending') },
				{ label: 'Everyone else', items: publishers.filter((p) => p.status !== 'pending') }
			].filter((section) => section.items.length > 0)
		: [];

	return (
		<div className="flex min-h-0 flex-1">
			<nav
				aria-label="Publishers"
				className={cn(
					'w-full shrink-0 overflow-y-auto p-2 md:w-72 md:border-e',
					picked && 'max-md:hidden'
				)}
			>
				{publishers === undefined ? (
					<div className="space-y-2 p-2" aria-busy="true">
						<output className="sr-only">Loading publishers…</output>
						{[0, 1, 2, 3].map((index) => (
							<Skeleton key={index} className="h-9 w-full" />
						))}
					</div>
				) : (
					sections.map((section) => (
						<div key={section.label}>
							<h2 className="px-2 pt-3 pb-1 text-xs font-medium text-muted-foreground">
								{section.label}
							</h2>
							<ul>
								{section.items.map((publisher) => {
									const info = adminStatusInfo[publisher.status];
									return (
										<li key={publisher._id}>
											<button
												type="button"
												className="flex w-full items-center gap-2 rounded-md p-2 text-start text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:bg-accent"
												aria-current={selected === publisher._id}
												onClick={() => {
													setSelectedId(publisher._id);
													setPicked(true);
												}}
											>
												<PublisherAvatar name={publisher.name} className="size-6" />
												<span className="min-w-0 flex-1 truncate">{publisher.name}</span>
												{publisher.status === 'suspended' ? (
													<info.icon
														className={cn('size-3.5', info.className)}
														aria-label={info.label}
													/>
												) : null}
											</button>
										</li>
									);
								})}
							</ul>
						</div>
					))
				)}
			</nav>

			<div className={cn('min-w-0 flex-1 overflow-y-auto', !picked && 'max-md:hidden')}>
				<div className="mx-auto max-w-2xl p-4 md:p-8">
					<Button
						variant="ghost"
						size="sm"
						className="mb-4 md:hidden"
						onClick={() => setPicked(false)}
					>
						<ArrowLeftIcon className="rtl:rotate-180" />
						Publishers
					</Button>
					{selected ? <PublisherDetail publisherId={selected} /> : null}
				</div>
			</div>
		</div>
	);
}

function PublisherDetail({ publisherId }: { publisherId: Id<'publishers'> }) {
	const publisher = useQuery(api.admin.publisher, { publisherId });
	const id = useId();
	const [viewing, setViewing] = useState<Id<'promotions'> | null>(null);
	if (publisher === undefined) {
		return (
			<div className="grid gap-4" aria-busy="true">
				<output className="sr-only">Loading publisher…</output>
				<Skeleton className="h-12 w-2/3" />
				<Skeleton className="h-16 w-full" />
			</div>
		);
	}
	if (publisher === null) return null;

	const followers = `${publisher.followers.toLocaleString('en-US')} ${publisher.followers === 1 ? 'follower' : 'followers'}`;
	return (
		<div className="grid gap-8">
			<header className="flex flex-wrap items-center gap-3">
				<PublisherAvatar name={publisher.name} className="size-12" />
				<div className="min-w-0 flex-1">
					<h2 className="truncate text-lg font-semibold">{publisher.name}</h2>
					<p className="text-sm text-muted-foreground">
						{publisher.category} · {followers}
					</p>
				</div>
				<PublisherAction publisher={publisher} />
			</header>

			<div className="grid gap-2 text-sm">
				<p className="flex flex-wrap items-center gap-2">
					<AdminBadge status={publisher.status} />
					<span className="text-muted-foreground">
						{publisher.status === 'pending' ? 'Applied' : 'Since'} {formatDay(publisher.since)}
						{publisher.statusReason ? ` · ${publisher.statusReason}` : ''}
					</span>
				</p>
				<p>{publisher.description}</p>
				{publisher.cadence || publisher.website ? (
					<p className="text-muted-foreground">
						{[publisher.cadence, publisher.website].filter(Boolean).join(' · ')}
					</p>
				) : null}
			</div>

			<section className="grid gap-3" aria-labelledby={`${id}-promotions`}>
				<h3 id={`${id}-promotions`} className="text-sm font-medium">
					Promotions
				</h3>
				{publisher.promotions.length === 0 ? (
					<p className="text-sm text-muted-foreground">Nothing published yet.</p>
				) : (
					<ul className="divide-y rounded-lg border text-sm">
						{publisher.promotions.map((promotion) => (
							<li key={promotion._id} className="flex items-center gap-3 p-3">
								<button
									type="button"
									className="min-w-0 flex-1 rounded-sm text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
									onClick={() => setViewing(promotion._id)}
								>
									<span className="block truncate font-medium underline-offset-4 hover:underline">
										{promotion.title}
									</span>
									<span className="block text-xs text-muted-foreground">
										{formatReceived(promotion.publishedAt)}
										{promotion.reports ? ` · ${formatReports(promotion.reports)}` : ''}
										{promotion.status === 'removed' ? ' · Taken down' : ''}
									</span>
								</button>
								<PromotionAction promotion={promotion} publisher={publisher.name} />
							</li>
						))}
					</ul>
				)}
			</section>

			<section className="grid gap-3" aria-labelledby={`${id}-history`}>
				<h3 id={`${id}-history`} className="text-sm font-medium">
					History
				</h3>
				{publisher.history.length === 0 ? (
					<p className="text-sm text-muted-foreground">Nothing yet.</p>
				) : (
					<ul className="grid gap-3 text-sm">
						{publisher.history.map((event) => (
							<li key={event._id} className="flex gap-3">
								<div className="min-w-0 flex-1">
									<p>
										<span className="font-medium">{event.actor}</span> {auditVerbs[event.action]}{' '}
										{event.target}
									</p>
									{event.reason ? (
										<p className="text-muted-foreground">
											{event.reason}
											{event.note ? ` · ${event.note}` : ''}
										</p>
									) : null}
								</div>
								<time
									dateTime={new Date(event._creationTime).toISOString()}
									className="shrink-0 text-xs text-muted-foreground tabular-nums"
								>
									{formatReceived(event._creationTime)}
								</time>
							</li>
						))}
					</ul>
				)}
			</section>

			<PromotionSheet promotionId={viewing} onClose={() => setViewing(null)} />
		</div>
	);
}

type Publisher = NonNullable<FunctionReturnType<typeof api.admin.publisher>>;

/**
 * The one action the publisher has in its status: Approve (waiting), Suspend (approved),
 * Reinstate (suspended). Approve and Reinstate happen at once; Suspend asks for a reason. It is
 * one button whose label changes, so keyboard focus stays on it after the action.
 */
function PublisherAction({ publisher }: { publisher: Publisher }) {
	const approve = useMutation(api.admin.approve);
	const suspend = useMutation(api.admin.suspend);
	const reinstate = useMutation(api.admin.reinstate);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
	const publisherId = publisher._id;

	const runNow = async (run: () => Promise<unknown>) => {
		setBusy(true);
		setFailed(false);
		try {
			await run();
		} catch {
			setFailed(true);
		} finally {
			setBusy(false);
		}
	};

	const action =
		publisher.status === 'pending'
			? {
					label: 'Approve',
					primary: true,
					run: () => runNow(() => approve({ publisherId }))
				}
			: publisher.status === 'approved'
				? {
						label: 'Suspend',
						run: () =>
							setConfirmation({
								key: `suspend-${publisherId}`,
								title: `Suspend ${publisher.name}?`,
								description: 'This is what happens:',
								consequences: suspendConsequences,
								confirmLabel: 'Suspend publisher',
								confirm: (reason, note) => suspend({ publisherId, reason, note })
							})
					}
				: { label: 'Reinstate', run: () => runNow(() => reinstate({ publisherId })) };

	return (
		<>
			<div className="flex flex-col items-end gap-1">
				<Button
					variant={'primary' in action ? 'default' : 'outline'}
					disabled={busy}
					focusableWhenDisabled
					onClick={action.run}
				>
					{action.label}
				</Button>
				{failed ? (
					<p role="alert" className="text-xs text-destructive">
						That didn’t go through. Try again.
					</p>
				) : null}
			</div>
			<ReasonDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
		</>
	);
}

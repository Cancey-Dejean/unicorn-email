'use client';

// The Series page itself, apart from where its series come from (issue 79, design 35 option 2):
// a list of series, and one open beside it with its next issue, the dates after and what went out.
import type { FunctionReturnType } from 'convex/server';
import { CheckIcon, CircleXIcon, FilePenIcon, HourglassIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import type { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { leadLabel, maxSeries, rhythmLabel } from '@/convex/lib/series';
import { editorHref, formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { statusInfo } from '../lists/status-badge';
import { longDay, seriesTime, shortDay } from './labels';

export type Series = FunctionReturnType<typeof api.series.list>[number];
export type Earlier = FunctionReturnType<typeof api.series.earlier>;
/** Null once done, or what to say when it was refused. */
export type Outcome = Promise<string | null>;

export function SeriesView({
	all,
	open,
	onOpen,
	earlier,
	onNew,
	onPause,
	onRemove
}: {
	all: Series[];
	/** The series open beside the list. */
	open: Series | undefined;
	onOpen: (seriesId: Id<'series'>) => void;
	/** Its earlier issues; undefined while they load. */
	earlier: Earlier | undefined;
	onNew: () => void;
	/** Pauses it, or resumes a paused one. */
	onPause: (series: Series) => Outcome;
	onRemove: (series: Series) => Outcome;
}) {
	return (
		<div className="mx-auto grid w-full max-w-5xl gap-6 p-4 lg:p-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid min-w-0 flex-1 basis-80 gap-1">
					<h2 className="text-lg font-semibold">What do you send regularly?</h2>
					<p className="text-sm text-muted-foreground">
						Each date gets its own draft. It goes out only once you approve it.
					</p>
				</div>
				<Button size="sm" disabled={all.length >= maxSeries} onClick={onNew}>
					<PlusIcon /> New series
				</Button>
			</header>
			{open === undefined ? (
				<p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
					No series yet. Start one for a letter, an update or an offer that comes round again.
				</p>
			) : (
				<div className="grid items-start gap-6 @3xl/main:grid-cols-[17rem_1fr]">
					<nav aria-label="Series">
						<ul className="grid gap-2">
							{all.map((series) => (
								<li key={series._id}>
									<button
										type="button"
										aria-current={series._id === open._id}
										onClick={() => onOpen(series._id)}
										className={cn(
											'grid w-full gap-0.5 rounded-lg border p-3 text-start text-sm break-words outline-none focus-visible:ring-2 focus-visible:ring-ring',
											series._id === open._id ? 'border-primary bg-accent/50' : 'hover:bg-accent/50'
										)}
									>
										<span className="min-w-0 font-medium">{series.name}</span>
										<span className="text-muted-foreground">
											{series.paused
												? 'Paused'
												: `${rhythmLabel(series.rhythm)}, next ${shortDay(series.day)}`}
										</span>
									</button>
								</li>
							))}
						</ul>
					</nav>
					<SeriesDetail
						key={open._id}
						series={open}
						earlier={earlier}
						onPause={() => onPause(open)}
						onRemove={() => onRemove(open)}
					/>
				</div>
			)}
		</div>
	);
}

const states = {
	waiting: {
		label: 'Needs your approval',
		icon: FilePenIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	approved: {
		label: 'Approved',
		icon: CheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	},
	review: {
		label: 'In review',
		icon: HourglassIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	rejected: { label: 'Not let through', icon: CircleXIcon, className: 'text-destructive' }
} as const;

function SeriesDetail({
	series,
	earlier,
	onPause,
	onRemove
}: {
	series: Series;
	earlier: Earlier | undefined;
	onPause: () => Outcome;
	onRemove: () => Outcome;
}) {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [removing, setRemoving] = useState(false);
	const { next } = series;
	const state = next && states[next.state];
	const approved = next?.state === 'approved' || next?.state === 'review';
	const time = seriesTime(series);
	return (
		<div className="grid min-w-0 gap-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid min-w-0 flex-1 basis-60 gap-1">
					<h3 className="text-lg font-semibold break-words">{series.name}</h3>
					<p className="text-sm text-muted-foreground">
						{rhythmLabel(series.rhythm)} at {time}. A draft is made {leadLabel(series.lead)} before.
					</p>
				</div>
				<div className="flex gap-2">
					<Button
						size="sm"
						variant="outline"
						disabled={busy}
						onClick={async () => {
							setBusy(true);
							setProblem(await onPause());
							setBusy(false);
						}}
					>
						{series.paused ? 'Resume' : 'Pause'}
					</Button>
					<Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>
						Remove
					</Button>
				</div>
				{problem ? (
					<p role="alert" className="basis-full text-sm text-destructive">
						{problem}
					</p>
				) : null}
			</header>
			<section aria-labelledby="series-next" className="grid gap-3 rounded-lg border p-4 text-sm">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h4 id="series-next" className="font-medium">
						{series.paused ? 'Paused' : `${longDay(series.day)}, ${time}`}
					</h4>
					{state && !series.paused ? (
						<Badge variant="outline" className={state.className}>
							<state.icon />
							{state.label}
						</Badge>
					) : null}
				</div>
				{series.paused ? (
					<p className="text-muted-foreground">
						No drafts are made and nothing goes out until you resume.
						{next ? ' The draft you have waits until then.' : null}
					</p>
				) : next ? (
					<>
						<p className="text-base break-words">{next.title}</p>
						<p className="text-muted-foreground">
							{next.state === 'approved'
								? `Goes to about ${formatCount(next.audience)} followers, counted again when it goes out.`
								: next.state === 'review'
									? 'You approved it. Unicorn Email checks sends from new publishers before they go out.'
									: next.state === 'rejected'
										? 'Unicorn Email didn’t let it through. Change it and approve it again, or it isn’t sent.'
										: 'Not approved by then? It isn’t sent, and the draft waits for the next date.'}
						</p>
						{series.missedDay && !approved ? (
							<p className="text-muted-foreground">
								Nobody approved it for {shortDay(series.missedDay)}, so nothing was sent then.
							</p>
						) : null}
						<div>
							<Link
								href={editorHref(next.templateId)}
								className={buttonVariants({
									size: 'sm',
									variant: approved ? 'outline' : 'default'
								})}
							>
								{approved ? 'Open' : 'Edit and approve'}
							</Link>
						</div>
					</>
				) : (
					<p className="text-muted-foreground">
						Its draft is made on {longDay(series.draftDay)}, and we’ll email{' '}
						{series.tells === 'you' ? 'you' : (series.tells.name ?? 'your team’s owner')} when it’s
						ready to edit.
					</p>
				)}
			</section>
			{series.paused ? null : (
				<section aria-labelledby="series-after" className="grid gap-2">
					<h4 id="series-after" className="text-sm font-medium">
						After that
					</h4>
					<p className="text-sm text-muted-foreground">{series.after.map(shortDay).join(' · ')}</p>
				</section>
			)}
			{earlier?.length ? <EarlierIssues issues={earlier} timeZone={series.timeZone} /> : null}
			{removing ? (
				<RemoveDialog
					series={series}
					approved={approved}
					onRemove={onRemove}
					onClose={() => setRemoving(false)}
				/>
			) : null}
		</div>
	);
}

/** "18,310 delivered · 46% opened", with no exact number under ten, or where the send is. */
function resultOf({ status, delivered, opened }: Earlier[number]) {
	if (status === 'canceled') return delivered === null ? 'Not sent' : 'Stopped';
	if (status === 'rejected') return states.rejected.label;
	if (status !== 'published') return statusInfo[status].label;
	if (delivered === null) return 'Fewer than 10 delivered';
	return `${formatCount(delivered)} delivered · ${
		opened === null ? 'fewer than 10' : `${Math.round((opened / delivered) * 100)}%`
	} opened`;
}

function EarlierIssues({ issues, timeZone }: { issues: Earlier; timeZone: string }) {
	const date = new Intl.DateTimeFormat('en-US', {
		timeZone,
		weekday: 'short',
		month: 'short',
		day: 'numeric'
	});
	return (
		<section aria-labelledby="series-earlier" className="grid gap-2">
			<h4 id="series-earlier" className="text-sm font-medium">
				Earlier issues
			</h4>
			<ul className="divide-y rounded-lg border text-sm">
				{issues.map((issue) => (
					<li
						key={issue.promotionId}
						className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2.5"
					>
						<span className="w-24 shrink-0 tabular-nums">{date.format(issue.at)}</span>
						<span className="min-w-0 flex-1 basis-40 break-words">
							{issue.status === 'published' ? (
								<Link
									href={`/studio/report/${issue.promotionId}`}
									className="underline-offset-4 hover:underline"
								>
									{issue.title}
								</Link>
							) : (
								issue.title
							)}
						</span>
						<span className="ms-auto text-muted-foreground tabular-nums">{resultOf(issue)}</span>
					</li>
				))}
			</ul>
		</section>
	);
}

/** Asks first: a series can't be brought back. */
function RemoveDialog({
	series,
	approved,
	onRemove,
	onClose
}: {
	series: Series;
	approved: boolean;
	onRemove: () => Outcome;
	onClose: () => void;
}) {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	return (
		<Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="break-words">Remove {series.name}?</DialogTitle>
					<DialogDescription>
						No more drafts are made
						{approved ? ', and the issue you approved doesn’t go out' : ''}. Issues already sent
						{series.next ? ', and the draft of the next one,' : ''} stay in Promotions.
					</DialogDescription>
				</DialogHeader>
				{problem ? (
					<p role="alert" className="text-sm text-destructive">
						{problem}
					</p>
				) : null}
				<DialogFooter>
					<Button variant="outline" disabled={busy} onClick={onClose}>
						Cancel
					</Button>
					<Button
						variant="destructive"
						disabled={busy}
						onClick={async () => {
							setBusy(true);
							const refusal = await onRemove();
							setBusy(false);
							setProblem(refusal);
							if (refusal === null) onClose();
						}}
					>
						Remove
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

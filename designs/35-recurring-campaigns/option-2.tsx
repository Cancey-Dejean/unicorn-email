'use client';

// 35 Recurring campaigns · Option 2: A series you approve
//
// A series has a name and a rhythm. Some days before each date it makes a new draft from the last
// issue, and the brand edits and approves it. Nothing goes out without that yes, so every issue is
// new and somebody has read it. The price is that someone has to come back each time; an issue
// not approved in time isn't sent, and its draft waits for the next date.
//
// Mobbin references (researched through the Mobbin MCP):
// - Xero — https://mobbin.com/screens/a9fd4294-4ac4-4d6f-94b6-cd3fd90634e1
//   Taken: each round is saved as a draft first, and approving is what lets it go.
// - Revolut Business — https://mobbin.com/screens/aa49498c-0d6f-4be5-96f3-60bba18a04df
//   Taken: a list of series, each with how often and the next date, and one open beside it.
// - Contra — https://mobbin.com/screens/765d853d-ab8a-4015-ae35-c90bb9fb8906
//   Taken: the schedule repeated back in plain words before it starts.
import { CheckIcon, FilePenIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { promotions } from '@/designs/mock/data';
import { formatCount } from '@/designs/mock/studio';
import { cn } from '@/lib/utils';
import { EditorPage } from './parts/editor-page';
import { PastSends, type Past } from './parts/past-sends';
import { RhythmFields, type Schedule } from './parts/rhythm-fields';
import {
	addDays,
	audience,
	longDay,
	nthDate,
	problemWith,
	rhythmLabel,
	shortDay,
	timeLabel,
	type Rhythm
} from './parts/schedule';

type Series = {
	id: string;
	name: string;
	rhythm: Rhythm;
	next: string;
	time: string;
	lead: number;
	/** The next issue's draft, once it has been made. */
	draft: string | null;
	paused?: boolean;
	past: Past[];
};

const start: Series[] = [
	{
		id: 'bench',
		name: 'From the bench',
		rhythm: 'fortnight',
		next: '2026-10-15',
		time: '09:00',
		lead: 5,
		draft: promotions.fenwickChair.title,
		past: [
			{ day: '2026-10-01', title: 'Why we saw oak in winter', delivered: 18310, opened: 46 },
			{ day: '2026-09-17', title: 'Three ways to join a leg', delivered: 17980, opened: 43 },
			{ day: '2026-09-03', title: 'The board that became a bed', delivered: 17450, opened: 48 }
		]
	},
	{
		id: 'stock',
		name: 'Ready to ship',
		rhythm: 'month',
		next: '2026-11-02',
		time: '09:00',
		lead: 3,
		draft: null,
		past: [{ day: '2026-10-02', title: 'Nine tables, ready now', delivered: 18310, opened: 34 }]
	}
];

type View = 'series' | 'new' | 'approve';
const views: { value: View; label: string }[] = [
	{ value: 'series', label: 'Series' },
	{ value: 'new', label: 'New series' },
	{ value: 'approve', label: 'Approving' }
];

export default function SeriesYouApprove() {
	const [view, setView] = useState<View>('series');
	const [list, setList] = useState(start);
	const [open, setOpen] = useState(start[0].id);
	const [approved, setApproved] = useState(false);
	const series = list.find((s) => s.id === open)!;
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'approve' ? (
				<Approving
					series={list[0]}
					approved={approved}
					onApprove={setApproved}
					onBack={() => {
						setOpen(list[0].id);
						setView('series');
					}}
				/>
			) : (
				<StudioShell
					title="Series"
					actions={
						<Button size="sm" onClick={() => setView('new')}>
							<PlusIcon /> New series
						</Button>
					}
				>
					<div className="mx-auto grid w-full max-w-5xl items-start gap-6 p-4 pb-32 lg:p-6 @3xl/main:grid-cols-[17rem_1fr]">
						<nav aria-label="Series">
							<ul className="grid gap-2">
								{list.map((s) => (
									<li key={s.id}>
										<button
											type="button"
											aria-current={s.id === open}
											onClick={() => setOpen(s.id)}
											className={cn(
												'grid w-full gap-0.5 rounded-lg border p-3 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
												s.id === open ? 'border-primary bg-accent/50' : 'hover:bg-accent/50'
											)}
										>
											<span className="font-medium">{s.name}</span>
											<span className="text-muted-foreground">
												{s.paused ? 'Paused' : `${rhythmLabel(s.rhythm)}, next ${shortDay(s.next)}`}
											</span>
										</button>
									</li>
								))}
							</ul>
						</nav>
						<SeriesDetail
							key={series.id}
							series={series}
							approved={approved && series.id === list[0].id}
							onReview={() => setView('approve')}
							onPause={() =>
								setList((all) =>
									all.map((s) => (s.id === series.id ? { ...s, paused: !s.paused } : s))
								)
							}
						/>
					</div>
					{view === 'new' ? (
						<NewSeries
							onClose={() => setView('series')}
							onCreate={(made) => {
								setList((all) => [...all, made]);
								setOpen(made.id);
								setView('series');
							}}
						/>
					) : null}
				</StudioShell>
			)}
		</>
	);
}

function SeriesDetail({
	series,
	approved,
	onReview,
	onPause
}: {
	series: Series;
	approved: boolean;
	onReview: () => void;
	onPause: () => void;
}) {
	const when = `${longDay(series.next)}, ${timeLabel(series.time)}`;
	return (
		<div className="grid min-w-0 gap-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid gap-1">
					<h2 className="text-lg font-semibold">{series.name}</h2>
					<p className="text-sm text-muted-foreground">
						{rhythmLabel(series.rhythm)} at {timeLabel(series.time)}. A draft is made {series.lead}{' '}
						days before.
					</p>
				</div>
				<Button size="sm" variant="outline" onClick={onPause}>
					{series.paused ? 'Resume' : 'Pause'}
				</Button>
			</header>
			<section aria-labelledby="next" className="grid gap-3 rounded-lg border p-4 text-sm">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 id="next" className="font-medium">
						{series.paused ? 'Paused' : when}
					</h3>
					{series.draft && !series.paused ? (
						<Badge
							variant="outline"
							className={
								approved
									? 'text-emerald-700 dark:text-emerald-400'
									: 'text-amber-700 dark:text-amber-400'
							}
						>
							{approved ? <CheckIcon /> : <FilePenIcon />}
							{approved ? 'Approved' : 'Needs your approval'}
						</Badge>
					) : null}
				</div>
				{series.paused ? (
					<p className="text-muted-foreground">
						No drafts are made and nothing goes out until you resume.
					</p>
				) : series.draft ? (
					<>
						<p className="text-base">{series.draft}</p>
						<p className="text-muted-foreground">
							{approved
								? `Goes to about ${formatCount(audience)} followers, counted again when it goes out.`
								: 'Not approved by then? It isn’t sent, and the draft waits for the next date.'}
						</p>
						<div>
							<Button size="sm" variant={approved ? 'outline' : 'default'} onClick={onReview}>
								{approved ? 'Open' : 'Edit and approve'}
							</Button>
						</div>
					</>
				) : (
					<p className="text-muted-foreground">
						Its draft is made on {longDay(addDays(series.next, -series.lead))}, and we’ll tell you
						when it’s ready to edit.
					</p>
				)}
			</section>
			<section aria-labelledby="after" className="grid gap-2">
				<h3 id="after" className="text-sm font-medium">
					After that
				</h3>
				<p className="text-sm text-muted-foreground">
					{[1, 2, 3].map((n) => shortDay(nthDate(series.next, series.rhythm, n))).join(' · ')}
				</p>
			</section>
			{series.past.length > 0 ? <PastSends title="Earlier issues" sends={series.past} /> : null}
		</div>
	);
}

const leads = [
	{ value: '1', label: '1 day before' },
	{ value: '3', label: '3 days before' },
	{ value: '5', label: '5 days before' }
];

function NewSeries({
	onClose,
	onCreate
}: {
	onClose: () => void;
	onCreate: (series: Series) => void;
}) {
	const [name, setName] = useState('');
	const [schedule, setSchedule] = useState<Schedule>({
		rhythm: 'week',
		first: '2026-10-20',
		time: '09:00'
	});
	const [lead, setLead] = useState('3');
	const why = problemWith(schedule.first, schedule.time);
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>New series</DialogTitle>
					<DialogDescription>
						Each date gets its own draft, copied from the issue before. It’s sent only once you
						approve it.
					</DialogDescription>
				</DialogHeader>
				<form
					className="grid gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						onCreate({
							id: `${name}-${schedule.first}`,
							name: name.trim(),
							rhythm: schedule.rhythm,
							next: schedule.first,
							time: schedule.time,
							lead: Number(lead),
							draft: null,
							past: []
						});
					}}
				>
					<div className="grid gap-1.5">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name"
							value={name}
							maxLength={60}
							placeholder="Saturday workshop"
							aria-describedby="name-hint"
							onChange={(event) => setName(event.target.value)}
						/>
						<p id="name-hint" className="text-xs text-muted-foreground">
							Only your team sees it.
						</p>
					</div>
					<RhythmFields value={schedule} onChange={setSchedule} why={why} />
					<div className="grid gap-1.5">
						<Label htmlFor="lead">Make the draft</Label>
						<Select items={leads} value={lead} onValueChange={(next) => next && setLead(next)}>
							<SelectTrigger id="lead" className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{leads.map((l) => (
									<SelectItem key={l.value} value={l.value}>
										{l.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					{why ? null : (
						<p className="rounded-lg border bg-muted/40 p-3 text-sm">
							{rhythmLabel(schedule.rhythm)} at {timeLabel(schedule.time)}, starting{' '}
							{longDay(schedule.first)}. Then{' '}
							{shortDay(nthDate(schedule.first, schedule.rhythm, 1))} and{' '}
							{shortDay(nthDate(schedule.first, schedule.rhythm, 2))}.
						</p>
					)}
					<DialogFooter>
						<Button type="button" variant="outline" onClick={onClose}>
							Cancel
						</Button>
						<Button type="submit" disabled={why !== null || name.trim() === ''}>
							Create series
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function Approving({
	series,
	approved,
	onApprove,
	onBack
}: {
	series: Series;
	approved: boolean;
	onApprove: (approved: boolean) => void;
	onBack: () => void;
}) {
	const when = `${longDay(series.next)} at ${timeLabel(series.time)}`;
	return (
		<EditorPage
			promotion={promotions.fenwickChair}
			back={`Back to ${series.name}`}
			onBack={onBack}
			actions={
				approved ? (
					<Button size="sm" variant="outline" onClick={() => onApprove(false)}>
						Take back
					</Button>
				) : (
					<Button size="sm" onClick={() => onApprove(true)}>
						<CheckIcon /> Approve
					</Button>
				)
			}
		>
			<output className="mx-auto block w-full max-w-3xl rounded-lg border bg-background px-4 py-3 text-sm">
				<span className="block font-medium">
					{approved ? `Approved for ${when}` : `The next ${series.name}, for ${when}`}
				</span>
				<span className="block text-muted-foreground">
					{approved
						? `Goes to about ${formatCount(audience)} followers. Change anything and you’ll be asked to approve it again.`
						: 'Copied from the issue before and edited yesterday. It goes out only if you approve it.'}
				</span>
			</output>
		</EditorPage>
	);
}

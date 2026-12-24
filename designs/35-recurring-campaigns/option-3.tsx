'use client';

// 35 Recurring campaigns · Option 3: Regular times and a line-up
//
// The brand picks its regular times, such as Tuesdays at 9:00, and lines up finished promotions.
// Each time takes the next one in line. Making and sending come apart: a brand can prepare a
// month in one afternoon, and the calendar shows the gaps. An empty time sends nothing. It is the
// most to learn and to build, and a promotion tied to a date can slip when the order changes.
//
// Mobbin references (researched through the Mobbin MCP):
// - Buffer — https://mobbin.com/screens/c1d2277e-00b7-4acc-aac0-19a548da5754
//   Taken: days switched on and off with a time each, and the queue filling the next ones.
// - Typefully — https://mobbin.com/screens/727da80d-c6e8-4a90-be51-659268a29937
//   Taken: empty times drawn on the calendar as faint outlines among the filled ones.
// - Hootsuite — https://mobbin.com/screens/8f8a2fdb-0356-4437-9847-50d5e121f771
//   Taken: a week read across, each send a small card under its day.
import { ArrowDownIcon, ArrowUpIcon, ClockIcon, PlusIcon, XIcon } from 'lucide-react';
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
import { Switch } from '@/components/ui/switch';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { formatCount } from '@/designs/mock/studio';
import { cn } from '@/lib/utils';
import {
	addDays,
	audience,
	dayNumber,
	longDay,
	shortDay,
	timeLabel,
	today,
	weekday
} from './parts/schedule';

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Weeks start on Monday, like today. */
const week = [1, 2, 3, 4, 5, 6, 0];

/** One time for each weekday that has one. */
type Times = Partial<Record<number, string>>;

const lineUp = [
	'From one oak board: the Fenwick chair',
	'How to oil a tabletop',
	'The Autumn Table: 20% off solid oak dining',
	'Meet Ines, who cuts every joint',
	'Holiday gift guide'
];

const days = Array.from({ length: 28 }, (_, n) => addDays(today, n));

type View = 'calendar' | 'times' | 'short';
const views: { value: View; label: string }[] = [
	{ value: 'calendar', label: 'Calendar' },
	{ value: 'times', label: 'Regular times' },
	{ value: 'short', label: 'Running out' }
];

export default function RegularTimes() {
	const [view, setView] = useState<View>('calendar');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			<CalendarPage
				key={view === 'short' ? 'short' : 'full'}
				first={view === 'short' ? lineUp.slice(0, 1) : lineUp}
				choosing={view === 'times'}
				onChoosing={(open) => setView(open ? 'times' : 'calendar')}
			/>
		</>
	);
}

function CalendarPage({
	first,
	choosing,
	onChoosing
}: {
	first: string[];
	choosing: boolean;
	onChoosing: (open: boolean) => void;
}) {
	const [times, setTimes] = useState<Times>({ 2: '09:00', 5: '16:00' });
	const [line, setLine] = useState(first);
	const [held, setHeld] = useState(false);
	const slots = days.filter((day) => day > today && times[weekday(day)]);
	const inSlot = new Map(slots.map((day, n) => [day, line[n] as string | undefined]));
	const gap = slots[line.length];
	const move = (from: number, to: number) =>
		setLine((list) => {
			const next = list.toSpliced(from, 1);
			next.splice(to, 0, list[from]);
			return next;
		});
	const whenLabel = (day: string) => timeLabel(times[weekday(day)]!);
	return (
		<StudioShell
			title="Calendar"
			actions={
				<Button size="sm" variant="outline" onClick={() => onChoosing(true)}>
					<ClockIcon /> Regular times
				</Button>
			}
		>
			<div className="mx-auto grid w-full max-w-6xl gap-6 p-4 pb-32 lg:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
					<div className="min-w-0 flex-1 basis-64">
						<p className="font-medium">
							{held
								? 'Sending is paused'
								: slots.length === 0
									? 'No regular times yet'
									: line.length === 0
										? 'Nothing is lined up'
										: `Next: ${longDay(slots[0])}, ${whenLabel(slots[0])}`}
						</p>
						<p className="text-muted-foreground">
							{held
								? 'Your line-up keeps its order and moves on when you resume.'
								: gap
									? `Nothing lined up for ${longDay(gap)} yet. An empty time sends nothing.`
									: `Each one goes to about ${formatCount(audience)} followers, counted again when it goes out.`}
						</p>
					</div>
					<Button size="sm" variant="outline" onClick={() => setHeld(!held)}>
						{held ? 'Resume' : 'Pause all'}
					</Button>
				</div>
				<div className="grid items-start gap-6 @4xl/main:grid-cols-[1fr_20rem]">
					<section aria-label="The next four weeks" className="hidden @2xl/main:block">
						<div className="grid grid-cols-7 border-s border-t text-xs">
							{week.map((d) => (
								<div key={d} className="border-e border-b px-2 py-1.5 text-muted-foreground">
									{dayNames[d].slice(0, 3)}
								</div>
							))}
							{days.map((day) => {
								const title = inSlot.get(day);
								return (
									<div
										key={day}
										className="flex min-h-28 min-w-0 flex-col gap-1.5 border-e border-b p-1.5"
									>
										<span
											className={cn(
												'grid size-5 place-items-center rounded-full tabular-nums',
												day === today && 'bg-primary text-primary-foreground'
											)}
										>
											{dayNumber(day)}
										</span>
										{inSlot.has(day) ? (
											<div
												className={cn(
													'grid gap-0.5 rounded-md border p-1.5',
													title ? 'bg-accent' : 'border-dashed text-muted-foreground',
													held && 'opacity-60'
												)}
											>
												<span className="tabular-nums">{whenLabel(day)}</span>
												<span className={title ? 'line-clamp-3 font-medium' : undefined}>
													{title ?? 'Empty'}
												</span>
											</div>
										) : null}
									</div>
								);
							})}
						</div>
					</section>
					<section aria-labelledby="line" className="grid min-w-0 gap-2">
						<div className="flex items-center justify-between gap-2">
							<h2 id="line" className="text-sm font-medium">
								Line-up
							</h2>
							<Button
								size="sm"
								variant="ghost"
								disabled={line.length === lineUp.length}
								onClick={() =>
									setLine((list) => [...list, lineUp.find((title) => !list.includes(title))!])
								}
							>
								<PlusIcon /> Add a promotion
							</Button>
						</div>
						<ol className="divide-y rounded-lg border text-sm">
							{line.map((title, n) => (
								<li key={title} className="grid gap-1 px-3 py-2.5">
									<div className="flex items-center gap-1 text-xs text-muted-foreground">
										<span className="me-auto tabular-nums">
											{slots[n]
												? `${shortDay(slots[n])}, ${whenLabel(slots[n])}`
												: 'After these four weeks'}
										</span>
										<Button
											size="icon-xs"
											variant="ghost"
											disabled={n === 0}
											aria-label={`Move ${title} earlier`}
											onClick={() => move(n, n - 1)}
										>
											<ArrowUpIcon />
										</Button>
										<Button
											size="icon-xs"
											variant="ghost"
											disabled={n === line.length - 1}
											aria-label={`Move ${title} later`}
											onClick={() => move(n, n + 1)}
										>
											<ArrowDownIcon />
										</Button>
										<Button
											size="icon-xs"
											variant="ghost"
											aria-label={`Take ${title} out of the line-up`}
											onClick={() => setLine((list) => list.filter((t) => t !== title))}
										>
											<XIcon />
										</Button>
									</div>
									<span className="font-medium">{title}</span>
								</li>
							))}
							{slots.slice(line.length, line.length + 2).map((day) => (
								<li key={day} className="px-3 py-2.5 text-muted-foreground">
									<span className="block text-xs tabular-nums">
										{shortDay(day)}, {whenLabel(day)}
									</span>
									Empty
								</li>
							))}
						</ol>
						<p className="text-xs text-muted-foreground">
							Each regular time takes the next one. A finished promotion joins from its Publish
							panel.
						</p>
					</section>
				</div>
			</div>
			{choosing ? (
				<TimesDialog
					times={times}
					onClose={() => onChoosing(false)}
					onSave={(next) => {
						setTimes(next);
						onChoosing(false);
					}}
				/>
			) : null}
		</StudioShell>
	);
}

function TimesDialog({
	times,
	onClose,
	onSave
}: {
	times: Times;
	onClose: () => void;
	onSave: (times: Times) => void;
}) {
	const [draft, setDraft] = useState(times);
	const count = week.filter((d) => draft[d] !== undefined).length;
	const missing = week.some((d) => draft[d] === '');
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Regular times</DialogTitle>
					<DialogDescription>
						Every week, each time sends the next promotion in your line-up. Eastern Time.
					</DialogDescription>
				</DialogHeader>
				<ul className="divide-y rounded-lg border text-sm">
					{week.map((d) => {
						const time = draft[d];
						return (
							<li key={d} className="flex min-h-12 items-center gap-3 px-3">
								<Switch
									id={`day-${d}`}
									checked={time !== undefined}
									onCheckedChange={(on) => setDraft({ ...draft, [d]: on ? '09:00' : undefined })}
								/>
								<Label htmlFor={`day-${d}`}>{dayNames[d]}</Label>
								{time === undefined ? null : (
									<Input
										type="time"
										value={time}
										aria-label={`${dayNames[d]} time`}
										aria-invalid={time === ''}
										className="ms-auto h-8 w-36"
										onChange={(event) => setDraft({ ...draft, [d]: event.target.value })}
									/>
								)}
							</li>
						);
					})}
				</ul>
				<p className="text-sm text-muted-foreground">
					{missing
						? 'Choose a time for each day that’s on.'
						: count > 3
							? `${count} a week is a lot for one brand. Followers who feel crowded mute or leave.`
							: count === 0
								? 'With no times, nothing goes out by itself.'
								: `${count} a week. Changing these moves your whole line-up.`}
				</p>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancel
					</Button>
					<Button disabled={missing} onClick={() => onSave(draft)}>
						Save times
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

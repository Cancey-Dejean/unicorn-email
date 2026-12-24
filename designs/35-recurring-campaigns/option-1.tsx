'use client';

// 35 Recurring campaigns · Option 1: One promotion on repeat
//
// Repeating is a third answer to "When?" in the Publish panel. The promotion goes out again on
// every date, as it was last saved. It is the least to learn, and right for something kept up to
// date, like a list of what's in stock. To keep followers from getting the same thing twice, a
// date with nothing changed since the last one is skipped, so the brand has to remember to edit.
//
// Mobbin references (researched through the Mobbin MCP):
// - Midday — https://mobbin.com/screens/1e57a708-b16d-47f0-9810-b07dc9e34905
//   Taken: the coming dates listed right under the settings, and how it ends.
// - HoneyBook — https://mobbin.com/screens/02b94ed9-700f-46e9-99cb-1ef82a1f32cd
//   Taken: one time or recurring as one choice in the side panel, its settings opening below.
// - PayPal — https://mobbin.com/screens/c21ea516-8c07-4850-b23b-11d911076096
//   Taken: only a start, how often, and never or after a number of times.
import { CalendarClockIcon, PauseIcon, PlayIcon, RepeatIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChoiceCard } from '@/components/topics/choice-card';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { promotions } from '@/designs/mock/data';
import { formatCount } from '@/designs/mock/studio';
import { EditorPage } from './parts/editor-page';
import { PastSends } from './parts/past-sends';
import { RhythmFields, type Schedule } from './parts/rhythm-fields';
import {
	audience,
	longDay,
	nthDate,
	problemWith,
	rhythmLabel,
	shortDay,
	timeLabel
} from './parts/schedule';

const promotion = promotions.autumnTable;

type View = 'set' | 'running' | 'same';
const views: { value: View; label: string }[] = [
	{ value: 'set', label: 'Setting up' },
	{ value: 'running', label: 'Repeating' },
	{ value: 'same', label: 'Nothing changed' }
];

export default function OnePromotionOnRepeat() {
	const [view, setView] = useState<View>('set');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'set' ? (
				<SettingUp onStart={() => setView('running')} />
			) : (
				<Repeating key={view} changed={view === 'running'} />
			)}
		</>
	);
}

function SettingUp({ onStart }: { onStart: () => void }) {
	const [repeat, setRepeat] = useState(true);
	const [schedule, setSchedule] = useState<Schedule>({
		rhythm: 'month',
		first: '2026-11-02',
		time: '09:00'
	});
	const [ends, setEnds] = useState(false);
	const [times, setTimes] = useState('6');
	const [confirming, setConfirming] = useState(false);
	const why = problemWith(schedule.first, schedule.time);
	const count = Number(times);
	const badCount = repeat && ends && !(Number.isInteger(count) && count >= 2 && count <= 52);
	const shown = repeat ? (ends ? Math.min(3, count) : 3) : 1;
	const time = why ? '' : timeLabel(schedule.time);
	return (
		<EditorPage
			promotion={promotion}
			back="Back to promotions"
			actions={
				<Popover defaultOpen>
					<PopoverTrigger render={<Button size="sm" />}>Publish</PopoverTrigger>
					<PopoverContent
						align="end"
						sideOffset={8}
						className="grid max-h-[calc(100svh-9rem)] w-96 max-w-[calc(100vw-1rem)] gap-4 overflow-y-auto"
					>
						{confirming ? (
							<>
								<h2 className="text-base font-semibold">
									{repeat ? 'Start repeating?' : 'Schedule it?'}
								</h2>
								<div className="grid gap-2 text-sm">
									<p>
										It goes out {longDay(schedule.first)} at {time}
										{repeat
											? `, then ${rhythmLabel(schedule.rhythm).toLowerCase()} ${ends ? `until it has gone out ${count} times` : 'until you stop it'}.`
											: '.'}
									</p>
									<p className="text-muted-foreground">
										About {formatCount(audience)} followers today, counted again each time. You can
										skip a date, pause or end it whenever you like.
									</p>
								</div>
								<div className="grid grid-cols-2 gap-2">
									<Button variant="secondary" onClick={() => setConfirming(false)}>
										Back
									</Button>
									<Button onClick={onStart}>{repeat ? 'Start' : 'Schedule'}</Button>
								</div>
							</>
						) : (
							<>
								<h2 className="text-base font-semibold">When should it go out?</h2>
								<fieldset className="grid grid-cols-2 gap-2">
									<legend className="sr-only">Once or on repeat</legend>
									<ChoiceCard
										name="repeat"
										checked={!repeat}
										onChoose={() => setRepeat(false)}
										title="Once"
										hint="On a day you pick"
									/>
									<ChoiceCard
										name="repeat"
										checked={repeat}
										onChoose={() => setRepeat(true)}
										title="On repeat"
										hint="Again and again"
									/>
								</fieldset>
								{repeat ? (
									<RhythmFields value={schedule} onChange={setSchedule} why={why} />
								) : (
									<OnceFields value={schedule} onChange={setSchedule} why={why} />
								)}
								{repeat ? (
									<fieldset className="grid gap-2 text-sm">
										<legend className="mb-2 font-medium">Ends</legend>
										<label className="flex min-h-8 items-center gap-2">
											<input
												type="radio"
												name="ends"
												className="size-4 accent-primary"
												checked={!ends}
												onChange={() => setEnds(false)}
											/>
											When I stop it
										</label>
										<div className="flex min-h-8 items-center gap-2">
											<label className="flex items-center gap-2">
												<input
													type="radio"
													name="ends"
													className="size-4 accent-primary"
													checked={ends}
													onChange={() => setEnds(true)}
												/>
												After
											</label>
											<Input
												type="number"
												min={2}
												max={52}
												value={times}
												disabled={!ends}
												aria-label="Number of times"
												aria-invalid={badCount}
												className="h-8 w-16"
												onChange={(event) => setTimes(event.target.value)}
											/>
											times
										</div>
										{badCount ? (
											<p className="text-xs text-destructive">Between 2 and 52 times.</p>
										) : null}
									</fieldset>
								) : null}
								{repeat && !why && !badCount ? (
									<div className="grid gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
										<ol className="grid gap-1.5">
											{Array.from({ length: shown }, (_, n) => (
												<li key={n} className="flex justify-between gap-3 tabular-nums">
													{longDay(nthDate(schedule.first, schedule.rhythm, n))}
													<span className="text-muted-foreground">{time}</span>
												</li>
											))}
										</ol>
										{!ends || count > 3 ? (
											<p className="text-muted-foreground">
												{ends ? `and ${count - 3} more` : 'and so on'}
											</p>
										) : null}
										<p className="border-t pt-2 text-xs text-muted-foreground">
											Each one sends the promotion as you last saved it. If nothing changed since
											the one before, that date is skipped, so nobody gets the same thing twice.
										</p>
									</div>
								) : null}
								<Button disabled={why !== null || badCount} onClick={() => setConfirming(true)}>
									Continue
								</Button>
							</>
						)}
					</PopoverContent>
				</Popover>
			}
		/>
	);
}

function OnceFields({
	value,
	onChange,
	why
}: {
	value: Schedule;
	onChange: (schedule: Schedule) => void;
	why: string | null;
}) {
	return (
		<div className="grid gap-2">
			<div className="grid grid-cols-2 gap-2">
				<Input
					type="date"
					aria-label="Date"
					value={value.first}
					aria-invalid={why !== null}
					onChange={(event) => onChange({ ...value, first: event.target.value })}
				/>
				<Input
					type="time"
					aria-label="Time"
					value={value.time}
					onChange={(event) => onChange({ ...value, time: event.target.value })}
				/>
			</div>
			<p className={why ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
				{why ?? 'Your time zone, Eastern Time.'}
			</p>
		</div>
	);
}

const coming = Array.from({ length: 4 }, (_, n) => nthDate('2026-11-02', 'month', n));

function Repeating({ changed }: { changed: boolean }) {
	const [skipped, setSkipped] = useState<string[]>([]);
	const [state, setState] = useState<'on' | 'paused' | 'ended'>('on');
	const [ending, setEnding] = useState(false);
	const next = coming.find((day) => !skipped.includes(day));
	const toggle = (day: string) =>
		setSkipped((list) => (list.includes(day) ? list.filter((d) => d !== day) : [...list, day]));
	return (
		<StudioShell title="Promotions">
			<div className="mx-auto grid w-full max-w-3xl gap-6 p-4 pb-32 lg:p-6">
				<header className="flex flex-wrap items-start gap-3">
					<div className="grid min-w-0 flex-1 basis-64 gap-1.5">
						<h2 className="text-lg font-semibold text-balance">{promotion.title}</h2>
						<div>
							<Badge variant="outline">
								<RepeatIcon />
								{state === 'on'
									? 'Every month, 9:00 AM'
									: state === 'paused'
										? 'Repeat paused'
										: 'Repeat ended'}
							</Badge>
						</div>
					</div>
					{state === 'ended' ? null : (
						<div className="flex gap-2">
							<Button
								size="sm"
								variant="outline"
								onClick={() => setState(state === 'on' ? 'paused' : 'on')}
							>
								{state === 'on' ? <PauseIcon /> : <PlayIcon />}
								{state === 'on' ? 'Pause' : 'Resume'}
							</Button>
							<Button size="sm" variant="outline" onClick={() => setEnding(true)}>
								End
							</Button>
						</div>
					)}
				</header>
				{ending ? (
					<div className="grid gap-3 rounded-lg border p-4 text-sm">
						<p>
							<span className="font-medium">End the repeat?</span> Nothing more goes out. What was
							delivered stays with your followers.
						</p>
						<div className="flex gap-2">
							<Button size="sm" variant="secondary" onClick={() => setEnding(false)}>
								Keep it
							</Button>
							<Button
								size="sm"
								variant="destructive"
								onClick={() => {
									setEnding(false);
									setState('ended');
								}}
							>
								End the repeat
							</Button>
						</div>
					</div>
				) : null}
				<section
					aria-labelledby="next"
					className="grid gap-3 rounded-lg border bg-muted/40 p-4 text-sm"
				>
					<h3 id="next" className="flex items-center gap-2 font-medium">
						<CalendarClockIcon className="size-4 text-muted-foreground" aria-hidden />
						{state === 'paused'
							? 'Paused. Nothing goes out until you resume.'
							: state === 'ended'
								? 'Ended. Nothing more goes out.'
								: !next
									? 'Every coming date is skipped'
									: changed
										? `Next: ${longDay(next)}, 9:00 AM`
										: `${longDay(next)} will be skipped`}
					</h3>
					{state === 'on' ? (
						<>
							<p className="text-muted-foreground">
								{changed
									? `Goes to about ${formatCount(audience)} followers, as you last saved it on Saturday. You can keep editing until then.`
									: 'Nothing has changed since it went out on October 2. Save a change before then and it goes out as planned.'}
							</p>
							<div>
								<Button size="sm" variant={changed ? 'outline' : 'default'}>
									Edit promotion
								</Button>
							</div>
						</>
					) : null}
				</section>
				{state === 'ended' ? null : (
					<section aria-labelledby="coming" className="grid gap-2">
						<h3 id="coming" className="text-sm font-medium">
							Coming dates
						</h3>
						<ul className="divide-y rounded-lg border text-sm">
							{coming.map((day) => {
								const off = skipped.includes(day);
								return (
									<li key={day} className="flex items-center gap-3 px-3 py-2">
										<span className={off ? 'text-muted-foreground line-through' : undefined}>
											{shortDay(day)}
										</span>
										{off ? <span className="text-muted-foreground">Skipped</span> : null}
										<Button
											size="sm"
											variant="ghost"
											className="ms-auto"
											aria-label={`${off ? 'Send on' : 'Skip'} ${longDay(day)}`}
											onClick={() => toggle(day)}
										>
											{off ? 'Undo' : 'Skip'}
										</Button>
									</li>
								);
							})}
						</ul>
					</section>
				)}
				<PastSends
					title="Already out"
					sends={[
						{ day: '2026-10-02', delivered: 18310, opened: 34 },
						{ day: '2026-09-02', delivered: null },
						{ day: '2026-08-02', delivered: 17120, opened: 39 }
					]}
				/>
			</div>
		</StudioShell>
	);
}

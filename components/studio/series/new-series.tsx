'use client';

// New series (issue 79, design 35 option 2): a name, a rhythm, and when each draft is made, said
// back in plain words before it starts.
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import type { Id } from '@/convex/_generated/dataModel';
import {
	addDays,
	isDay,
	isTime,
	leadLabel,
	leads,
	maxSeriesName,
	nthDay,
	rhythmLabel,
	rhythms,
	type Rhythm
} from '@/convex/lib/series';
import { inputsOf, timeZoneName } from '../publish-flow';
import { longDay, shortDay, timeLabel } from './labels';
import type { Outcome } from './series-view';

export type NewSeriesInput = {
	name: string;
	rhythm: Rhythm;
	first: string;
	time: string;
	timeZone: string;
	lead: number;
	startFrom?: Id<'templates'>;
};

const blank = 'blank';
const leadChoices = leads.map((lead) => ({
	value: String(lead),
	label: `${leadLabel(lead)} before`
}));

/** Why a schedule can't start, or null. `today` is the reader's own day. */
function problemWith(first: string, time: string, today: string) {
	if (!isDay(first)) return 'Choose the first date.';
	if (!isTime(time)) return 'Choose a time.';
	if (first <= today) return 'The first date has to be after today.';
	return first > addDays(today, 364) ? 'The first date has to be within a year.' : null;
}

function Choice<Value extends string>({
	id,
	label,
	choices,
	value,
	onChange
}: {
	id: string;
	label: string;
	choices: readonly { value: Value; label: string }[];
	value: Value;
	onChange: (value: Value) => void;
}) {
	return (
		<div className="grid min-w-0 gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			<Select items={choices} value={value} onValueChange={(next) => next && onChange(next)}>
				<SelectTrigger id={id} className="w-full">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{choices.map((choice) => (
						<SelectItem key={choice.value} value={choice.value}>
							{choice.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

export function NewSeries({
	templates,
	onCreate,
	onClose
}: {
	/** The publisher's templates, any of which the first issue can start from. */
	templates: { _id: Id<'templates'>; name: string }[];
	onCreate: (series: NewSeriesInput) => Outcome;
	onClose: () => void;
}) {
	const [today] = useState(() => inputsOf(Date.now()).date);
	const [name, setName] = useState('');
	const [rhythm, setRhythm] = useState<Rhythm>('week');
	const [first, setFirst] = useState(() => addDays(today, 7));
	const [time, setTime] = useState('09:00');
	const [lead, setLead] = useState('3');
	const [startFrom, setStartFrom] = useState<string>(blank);
	const [busy, setBusy] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);
	const why = problemWith(first, time, today);
	return (
		<Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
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
					onChange={() => setRefusal(null)}
					onSubmit={async (event) => {
						event.preventDefault();
						if (busy || why !== null || !name.trim()) return;
						setBusy(true);
						const refused = await onCreate({
							name,
							rhythm,
							first,
							time,
							timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
							lead: Number(lead),
							startFrom: startFrom === blank ? undefined : (startFrom as Id<'templates'>)
						});
						setBusy(false);
						setRefusal(refused);
						if (refused === null) onClose();
					}}
				>
					<div className="grid gap-1.5">
						<Label htmlFor="series-name">Name</Label>
						<Input
							id="series-name"
							value={name}
							maxLength={maxSeriesName}
							placeholder="Saturday workshop"
							aria-describedby="series-name-hint"
							onChange={(event) => setName(event.target.value)}
						/>
						<p id="series-name-hint" className="text-xs text-muted-foreground">
							Only your team sees it.
						</p>
					</div>
					<Choice
						id="series-rhythm"
						label="How often"
						choices={rhythms}
						value={rhythm}
						onChange={setRhythm}
					/>
					<div className="grid gap-1.5">
						<div className="grid grid-cols-2 gap-2">
							<div className="grid min-w-0 gap-1.5">
								<Label htmlFor="series-first">First one</Label>
								<Input
									id="series-first"
									type="date"
									min={addDays(today, 1)}
									max={addDays(today, 364)}
									value={first}
									aria-invalid={why !== null}
									aria-describedby="series-when"
									onChange={(event) => setFirst(event.target.value)}
								/>
							</div>
							<div className="grid min-w-0 gap-1.5">
								<Label htmlFor="series-time">Time</Label>
								<Input
									id="series-time"
									type="time"
									value={time}
									aria-describedby="series-when"
									onChange={(event) => setTime(event.target.value)}
								/>
							</div>
						</div>
						<p
							id="series-when"
							className={why ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
						>
							{why ?? `Your time zone, ${timeZoneName}.`}
						</p>
					</div>
					<Choice
						id="series-lead"
						label="Make the draft"
						choices={leadChoices}
						value={lead}
						onChange={setLead}
					/>
					{templates.length > 0 ? (
						<Choice
							id="series-start"
							label="Start the first draft from"
							choices={[
								{ value: blank, label: 'Blank' },
								...templates.map((t) => ({ value: t._id as string, label: t.name }))
							]}
							value={startFrom}
							onChange={setStartFrom}
						/>
					) : null}
					{why ? null : (
						<p className="rounded-lg border bg-muted/40 p-3 text-sm">
							{rhythmLabel(rhythm)} at {timeLabel(time)}, starting {longDay(first)}. Then{' '}
							{shortDay(nthDay(first, rhythm, 1))} and {shortDay(nthDay(first, rhythm, 2))}.
						</p>
					)}
					{refusal ? (
						<p role="alert" className="text-sm text-destructive">
							{refusal}
						</p>
					) : null}
					<DialogFooter>
						<Button type="button" variant="outline" disabled={busy} onClick={onClose}>
							Cancel
						</Button>
						<Button type="submit" disabled={busy || why !== null || !name.trim()}>
							Create series
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

'use client';

// 34 A/B subjects · Option 1: Test on a few, winner to the rest
//
// A small part of the audience gets A or B. After a few hours the one opened more goes to
// everyone else by itself. The brand sets it up once and is done; the price is that most
// followers get the promotion later. When the two are too close to call, A goes out.
//
// Mobbin references (researched through the Mobbin MCP):
// - Kajabi — https://mobbin.com/screens/e7743fa1-4f85-4c35-9757-dff7a71b7722
//   Taken: one bar split into A, B and the winner's part, and what goes out if it's inconclusive.
// - beehiiv — https://mobbin.com/screens/1cad0c7c-06f9-4be5-a3a4-bcce26402b67
//   Taken: the second subject opens right under the first, in the same panel.
// - HubSpot — https://mobbin.com/screens/c5b7f775-6430-4cac-96ee-1fdca1e4fe20
//   Taken: only three settings: how many are in the test, how long it runs, and the fallback.
import { ClockIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { PublishPanel } from './parts/publish-panel';
import { Facts, ReportPage } from './parts/report-page';
import { Results } from './parts/results';
import { SplitBar } from './parts/split-bar';
import {
	audience,
	letters,
	people,
	percent,
	rateOf,
	subjects,
	verdict,
	type Result
} from './parts/subjects';

const waits = [
	{ value: '2', label: '2 hours' },
	{ value: '4', label: '4 hours' },
	{ value: '8', label: '8 hours' },
	{ value: '24', label: '1 day' }
];

const result = (a: number, b: number): Result[] => [
	{ subject: subjects[0], delivered: 1840, opened: a },
	{ subject: subjects[1], delivered: 1840, opened: b }
];
const rest = audience - 3680;

type View = 'set' | 'testing' | 'winner' | 'close';
const views: { value: View; label: string }[] = [
	{ value: 'set', label: 'Setting up' },
	{ value: 'testing', label: 'Testing' },
	{ value: 'winner', label: 'Winner' },
	{ value: 'close', label: 'Too close' }
];

export default function WinnerToTheRest() {
	const [view, setView] = useState<View>('set');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'set' ? (
				<SettingUp />
			) : view === 'testing' ? (
				<Testing />
			) : (
				<Decided key={view} results={view === 'winner' ? result(699, 810) : result(702, 718)} />
			)}
		</>
	);
}

function SettingUp() {
	const [list, setList] = useState(subjects.slice(0, 2));
	const [share, setShare] = useState(20);
	const [wait, setWait] = useState('4');
	const each = Math.floor((audience * share) / 200);
	const left = audience - each * 2;
	const hours = waits.find((w) => w.value === wait)!.label;
	return (
		<PublishPanel
			subjects={list}
			onSubjects={setList}
			confirm={
				list.length > 1 ? (
					<p>
						{people(each)} followers get subject A and {people(each)} get subject B straight away.
						In {hours}, the one opened more goes to the other {people(left)}.
					</p>
				) : (
					<p>This starts delivering straight away to {people(audience)} followers.</p>
				)
			}
			action={list.length > 1 ? 'Start the test' : undefined}
		>
			<div className="grid gap-4 rounded-lg border p-3 text-sm">
				<div className="grid gap-2">
					<div className="flex items-baseline justify-between gap-3">
						<Label htmlFor="share">Test on</Label>
						<span className="text-muted-foreground tabular-nums">{share}% of followers</span>
					</div>
					<input
						id="share"
						type="range"
						min={10}
						max={50}
						step={5}
						value={share}
						aria-valuetext={`${share}% of followers`}
						onChange={(event) => setShare(Number(event.target.value))}
						className="h-6 w-full cursor-pointer accent-primary"
					/>
					<SplitBar each={each} count={2} rest={left} restLabel="Winner" />
				</div>
				<div className="flex items-center justify-between gap-3">
					<Label htmlFor="wait">Choose the winner after</Label>
					<Select items={waits} value={wait} onValueChange={(next) => next && setWait(next)}>
						<SelectTrigger id="wait" size="sm">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{waits.map((w) => (
								<SelectItem key={w.value} value={w.value}>
									{w.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<p className="text-xs text-muted-foreground">
					Picked at random. The one opened more goes to the rest by itself; if they’re too close to
					call, A does.
				</p>
			</div>
		</PublishPanel>
	);
}

function Testing() {
	const [stopped, setStopped] = useState<number | null>(null);
	const results = result(412, 489);
	return (
		<ReportPage when="Test started today, 9:00 AM">
			<section aria-labelledby="test" className="grid gap-4">
				<div className="grid gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
					<h2 id="test" className="flex items-center gap-2 font-medium">
						<ClockIcon className="size-4 text-muted-foreground" aria-hidden />
						{stopped === null
							? 'Testing two subjects'
							: `Subject ${letters[stopped]} is going to the rest`}
					</h2>
					{stopped === null ? (
						<>
							<Progress value={45} aria-label="Time passed in the test" />
							<p className="text-muted-foreground">
								The one opened more goes to the other {people(rest)} followers at 1:00 PM, in about
								2 hours.
							</p>
							<div className="flex flex-wrap gap-2">
								{results.map((_, index) => (
									<Button
										key={letters[index]}
										size="sm"
										variant="outline"
										onClick={() => setStopped(index)}
									>
										Send {letters[index]} now
									</Button>
								))}
							</div>
						</>
					) : (
						<p className="text-muted-foreground">
							You ended the test early. {people(rest)} followers get it now.
						</p>
					)}
				</div>
				<Results results={results} best={stopped} badge="Going to the rest" />
			</section>
		</ReportPage>
	);
}

function Decided({ results }: { results: Result[] }) {
	const { best, clear } = verdict(results);
	const sent = clear ? best : 0;
	const opened =
		Math.round(rest * (rateOf(results[sent]) + 0.02)) + results[0].opened + results[1].opened;
	return (
		<ReportPage when="Sent yesterday · test 9:00 AM, everyone else 1:00 PM">
			<Facts
				facts={[
					{ label: 'Delivered', value: people(audience) },
					{ label: 'Opened', value: percent(opened / audience) },
					{ label: 'In the test', value: people(audience - rest) }
				]}
			/>
			<section aria-labelledby="test" className="grid gap-3">
				<div className="text-sm">
					<h2 id="test" className="font-medium">
						{clear ? `Subject ${letters[best]} was opened more` : 'Too close to call'}
					</h2>
					<p className="text-muted-foreground">
						{clear
							? `It went to the other ${people(rest)} followers at 1:00 PM.`
							: `A gap this small can be chance, so A went to the other ${people(rest)} followers at 1:00 PM.`}
					</p>
				</div>
				<Results results={results} best={sent} badge="Sent to the rest" />
				<p className="text-xs text-muted-foreground">Counted when the test ended.</p>
			</section>
		</ReportPage>
	);
}

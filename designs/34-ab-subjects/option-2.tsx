'use client';

// 34 A/B subjects · Option 2: Half and half
//
// Everyone gets the promotion at once: half with A, half with B. There is nothing to set and
// nobody waits. The report says which was opened more, to learn from next time; it can't help
// this send. The largest groups, so the surest answer, and the only one that suits a small brand.
//
// Mobbin references (researched through the Mobbin MCP):
// - Kit — https://mobbin.com/screens/f60e0adb-3b56-484b-b9a4-e7f47bd72d76
//   Taken: two labelled subject fields and nothing else to fill in.
// - Customer.io — https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6
//   Taken: an even 50/50, with each version's share opened and the count under it.
// - Hootsuite — https://mobbin.com/screens/087e19fd-ca99-4e8f-8fd8-5766a90bf27f
//   Taken: the two side by side, the same measures in the same order.
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
import { Letter } from './parts/letter';
import { PublishPanel } from './parts/publish-panel';
import { Facts, ReportPage } from './parts/report-page';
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

const half = audience / 2;
const result = (a: number, b: number): Result[] => [
	{ subject: subjects[0], delivered: half, opened: a },
	{ subject: subjects[1], delivered: half, opened: b }
];

type View = 'set' | 'clear' | 'close';
const views: { value: View; label: string }[] = [
	{ value: 'set', label: 'Setting up' },
	{ value: 'clear', label: 'Report' },
	{ value: 'close', label: 'Too close' }
];

export default function HalfAndHalf() {
	const [view, setView] = useState<View>('set');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'set' ? (
				<SettingUp />
			) : (
				<Report key={view} results={view === 'clear' ? result(4140, 4692) : result(4378, 4425)} />
			)}
		</>
	);
}

function SettingUp() {
	const [list, setList] = useState(subjects.slice(0, 2));
	return (
		<PublishPanel
			subjects={list}
			onSubjects={setList}
			confirm={
				<p>
					This starts delivering straight away to {people(audience)} followers
					{list.length > 1 ? ': half get subject A and half get subject B' : ''}.
				</p>
			}
		>
			<div className="grid gap-2">
				<SplitBar each={half} count={2} rest={0} restLabel="" />
				<p className="text-xs text-muted-foreground">
					Everyone gets it at the same time, with one subject or the other, picked at random. The
					report shows which was opened more.
				</p>
			</div>
		</PublishPanel>
	);
}

function Report({ results }: { results: Result[] }) {
	const { best, clear } = verdict(results);
	const [kept, setKept] = useState(false);
	const opened = results[0].opened + results[1].opened;
	return (
		<ReportPage when="Sent Nov 10 · totals since then">
			<Facts
				facts={[
					{ label: 'Delivered', value: people(audience) },
					{ label: 'Opened', value: percent(opened / audience) },
					{ label: 'Favorited', value: '6%' }
				]}
			/>
			<section aria-labelledby="test" className="grid gap-3">
				<div className="text-sm">
					<h2 id="test" className="font-medium">
						{clear ? `Subject ${letters[best]} was opened more` : 'Both did about the same'}
					</h2>
					<p className="text-muted-foreground">
						{clear
							? `About ${people(Math.round((rateOf(results[best]) - rateOf(results[1 - best])) * 100))} more people in every 100 opened it.`
							: 'A gap this small can be chance, so don’t read much into it.'}
					</p>
				</div>
				<ol className="grid gap-3 sm:grid-cols-2">
					{results.map((result, index) => {
						const won = clear && index === best;
						return (
							<li
								key={letters[index]}
								className={cn(
									'flex flex-col gap-4 rounded-lg border p-4 text-sm',
									won && 'border-primary'
								)}
							>
								<div className="flex items-center gap-2">
									<Letter index={index} strong={won} />
									{won ? <Badge variant="secondary">Opened more</Badge> : null}
								</div>
								<p className="flex-1 font-medium text-pretty">{result.subject}</p>
								<div>
									<p className="text-3xl font-semibold tabular-nums">{percent(rateOf(result))}</p>
									<p className="text-muted-foreground tabular-nums">
										{people(result.opened)} of {people(result.delivered)} opened it
									</p>
								</div>
							</li>
						);
					})}
				</ol>
				{clear ? (
					<div className="flex flex-wrap items-center gap-3 text-sm">
						<Button
							size="sm"
							variant="outline"
							disabled={kept || best === 0}
							onClick={() => setKept(true)}
						>
							Use {letters[best]} as the title
						</Button>
						<p aria-live="polite" className="text-muted-foreground">
							{kept
								? 'Done. Your brand page shows it now; inboxes keep what they got.'
								: 'For your brand page. Inboxes keep what they got.'}
						</p>
					</div>
				) : null}
			</section>
		</ReportPage>
	);
}

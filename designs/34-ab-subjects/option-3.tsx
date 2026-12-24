'use client';

// 34 A/B subjects · Option 3: Test, then you choose
//
// Up to three subjects go to a small part of the audience, and the rest wait for the brand to
// choose. The page shows each as it looks in an inbox, with its share opened so far. The most
// control, and room for taste as well as numbers, but someone has to come back; if nobody does
// within a day, A goes out.
//
// Mobbin references (researched through the Mobbin MCP):
// - Klaviyo — https://mobbin.com/screens/5def8815-dfc9-43ae-9ff2-b383c9ed5625
//   Taken: choosing the winner by hand, with a last look that says the test ends there.
// - Customer.io — https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6
//   Taken: a button to pick a winner beside each version while the test runs.
// - Shopify — https://mobbin.com/screens/ec3bc76f-7f80-4bde-8a23-2f108149f0e0
//   Taken: the share in the test beside about how many people that is.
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
import { Letter } from './parts/letter';
import { PublishPanel } from './parts/publish-panel';
import { ReportPage } from './parts/report-page';
import { Results } from './parts/results';
import { SplitBar } from './parts/split-bar';
import {
	audience,
	letters,
	people,
	percent,
	promotion,
	publisher,
	rateOf,
	subjects,
	verdict,
	type Result
} from './parts/subjects';

const each = 1226;
const rest = audience - each * 3;
const results: Result[] = [464, 537, 427].map((opened, index) => ({
	subject: subjects[index],
	delivered: each,
	opened
}));

type View = 'set' | 'choose' | 'sent';
const views: { value: View; label: string }[] = [
	{ value: 'set', label: 'Setting up' },
	{ value: 'choose', label: 'Choosing' },
	{ value: 'sent', label: 'Sent' }
];

export default function TestThenChoose() {
	const [view, setView] = useState<View>('set');
	const [sent, setSent] = useState(1);
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'set' ? (
				<SettingUp />
			) : view === 'choose' ? (
				<Choosing
					onSend={(index) => {
						setSent(index);
						setView('sent');
					}}
				/>
			) : (
				<Sent index={sent} />
			)}
		</>
	);
}

function SettingUp() {
	const [list, setList] = useState(subjects);
	const [share, setShare] = useState('20');
	const inEach = Math.floor((audience * Number(share)) / 100 / list.length);
	const left = audience - inEach * list.length;
	return (
		<PublishPanel
			subjects={list}
			onSubjects={setList}
			max={3}
			action={list.length > 1 ? 'Start the test' : undefined}
			confirm={
				list.length > 1 ? (
					<p>
						{people(inEach * list.length)} followers get one of your {list.length} subjects straight
						away. The other {people(left)} wait until you choose one, or get A tomorrow at 9:00 AM.
					</p>
				) : (
					<p>This starts delivering straight away to {people(audience)} followers.</p>
				)
			}
		>
			<div className="grid gap-3 rounded-lg border p-3 text-sm">
				<div className="flex items-center justify-between gap-3">
					<span className="font-medium">Test on</span>
					<ToggleGroup
						variant="outline"
						size="sm"
						aria-label="Followers in the test"
						value={[share]}
						onValueChange={(next) => next[0] && setShare(next[0])}
					>
						{['10', '20', '30'].map((value) => (
							<ToggleGroupItem key={value} value={value}>
								{value}%
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				</div>
				<SplitBar each={inEach} count={list.length} rest={left} restLabel="Your pick" />
				<p className="text-xs text-muted-foreground">
					Picked at random. The rest wait for you to choose. If you haven’t within a day, A goes
					out.
				</p>
			</div>
		</PublishPanel>
	);
}

function Choosing({ onSend }: { onSend: (index: number) => void }) {
	const [asking, setAsking] = useState(false);
	const [chosen, setChosen] = useState(1);
	const { best, clear } = verdict(results);
	return (
		<ReportPage when="Test started today, 9:00 AM">
			<section aria-labelledby="choose" className="grid grid-cols-1 gap-4">
				<div className="grid gap-1 rounded-lg border bg-muted/40 p-4 text-sm">
					<h2 id="choose" className="font-medium">
						Which subject should the rest get?
					</h2>
					<p className="text-muted-foreground">
						{people(rest)} followers are waiting. If you don’t choose by tomorrow at 9:00 AM, A goes
						out.
					</p>
				</div>
				<ol className="grid grid-cols-1 gap-3">
					{results.map((result, index) => {
						const leads = clear && index === best;
						return (
							<li
								key={letters[index]}
								className={cn(
									'grid grid-cols-1 gap-4 rounded-lg border p-4',
									leads && 'border-primary'
								)}
							>
								<div className="flex items-start gap-3 text-sm">
									<PublisherAvatar publisher={publisher} className="size-10" />
									<div className="min-w-0 flex-1">
										<p className="text-muted-foreground">{publisher.name}</p>
										<p className="font-medium text-pretty">{result.subject}</p>
										<p className="truncate text-muted-foreground">{promotion.preheader}</p>
									</div>
								</div>
								<div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3 text-sm">
									<Letter index={index} strong={leads} />
									<p className="tabular-nums">
										<span className="font-semibold">{percent(rateOf(result))}</span>{' '}
										<span className="text-muted-foreground">
											opened, {people(result.opened)} of {people(result.delivered)}
										</span>
									</p>
									{leads ? <Badge variant="secondary">Opened most</Badge> : null}
									<Button
										size="sm"
										variant={leads ? 'default' : 'outline'}
										className="ms-auto"
										onClick={() => {
											setChosen(index);
											setAsking(true);
										}}
									>
										Send {letters[index]} to the rest
									</Button>
								</div>
							</li>
						);
					})}
				</ol>
				<p className="text-xs text-muted-foreground">
					Most opens come in the first few hours, so an early lead can still change.
				</p>
			</section>
			<Dialog open={asking} onOpenChange={setAsking}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Send subject {letters[chosen]} to the rest?</DialogTitle>
						<DialogDescription>
							{people(rest)} followers get “{results[chosen].subject}” straight away, and the test
							ends. This can’t be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setAsking(false)}>
							Cancel
						</Button>
						<Button onClick={() => onSend(chosen)}>Send {letters[chosen]}</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</ReportPage>
	);
}

function Sent({ index }: { index: number }) {
	return (
		<ReportPage when="Sent today · test 9:00 AM, everyone else 2:15 PM">
			<section aria-labelledby="test" className="grid gap-3">
				<div className="text-sm">
					<h2 id="test" className="font-medium">
						You chose subject {letters[index]}
					</h2>
					<p className="text-muted-foreground">
						It went to the other {people(rest)} followers at 2:15 PM.
					</p>
				</div>
				<Results results={results} best={index} badge="Your pick" />
				<p className="text-xs text-muted-foreground">Counted when you chose.</p>
			</section>
		</ReportPage>
	);
}

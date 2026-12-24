'use client';

// A send's subject test on its report (issue 79, design 34 option 1): while it runs, when the
// winner goes out and the way to end it early; then which subject went to the rest and why. Totals
// only, and none from fewer than ten people.
import { useMutation } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { FlaskConicalIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { api } from '@/convex/_generated/api';
import { atLabel } from '@/lib/rate-limits';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { letters, Letter } from '../subject-test';
import { countText, rate } from './numbers';

export type SubjectTestReport = NonNullable<
	FunctionReturnType<typeof api.analytics.report>['test']
>;
type Subject = 0 | 1;

/** `n` followers, or "everyone else" when it isn't known well enough to say. */
const others = (n: number) =>
	n > 0 ? `the other ${formatCount(n)} ${n === 1 ? 'follower' : 'followers'}` : 'everyone else';

export function SubjectTestSection({ test }: { test: SubjectTestReport }) {
	return (
		<section aria-labelledby="subject-test" className="grid gap-3">
			{test.state === 'chosen' ? <Chosen test={test} /> : <Running test={test} />}
			<Results test={test} />
			{test.state === 'chosen' ? (
				<p className="text-xs text-muted-foreground">Counted when the test ended.</p>
			) : null}
		</section>
	);
}

function Chosen({ test }: { test: SubjectTestReport }) {
	const letter = letters[test.chosen ?? 0];
	const to = `${others(test.rest)} ${test.chosenAt ? atLabel(test.chosenAt) : ''}`.trim();
	return (
		<div className="text-sm">
			<h2 id="subject-test" className="font-medium">
				{test.how === 'opened'
					? `Subject ${letter} was opened more`
					: test.how === 'close'
						? 'Too close to call'
						: `You chose subject ${letter}`}
			</h2>
			<p className="text-muted-foreground">
				{test.how === 'opened'
					? `It went to ${to}.`
					: test.how === 'close'
						? `A gap this small can be chance, so ${letter} went to ${to}.`
						: `The test ended early, and it went to ${to}.`}
			</p>
		</div>
	);
}

function Running({ test }: { test: SubjectTestReport }) {
	const waiting = test.state === 'waiting' && test.endsAt !== undefined;
	return (
		<div className="grid gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
			<h2 id="subject-test" className="flex items-center gap-2 font-medium">
				<FlaskConicalIcon className="size-4 text-muted-foreground" aria-hidden />
				{test.state === 'paused'
					? 'The test is paused'
					: test.state === 'stopped'
						? 'The test was stopped'
						: 'Testing two subjects'}
			</h2>
			{waiting ? <TimePassed endsAt={test.endsAt!} hours={test.hours} /> : null}
			<p className="text-muted-foreground">
				{waiting
					? `The one opened more goes to ${others(test.rest)} ${atLabel(test.endsAt!)}.`
					: test.state === 'paused'
						? 'Opens still count. Nothing goes to anyone else until you resume it from the editor.'
						: test.state === 'stopped'
							? 'It was stopped before a subject was chosen, so nobody else got it.'
							: 'Its copies are going out. Opens are counted once they’re all delivered.'}
			</p>
			{waiting ? <EndEarly test={test} /> : null}
		</div>
	);
}

function TimePassed({ endsAt, hours }: { endsAt: number; hours: number }) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 30_000);
		return () => clearInterval(timer);
	}, []);
	const length = hours * 60 * 60_000;
	const passed = Math.min(1, Math.max(0, 1 - (endsAt - now) / length));
	return <Progress value={Math.round(passed * 100)} aria-label="Time passed in the test" />;
}

/** Send A now, or B: asked once more, since delivered copies can't be taken back. */
function EndEarly({ test }: { test: SubjectTestReport }) {
	const sendSubject = useMutation(api.campaigns.sendSubject);
	const [asking, setAsking] = useState<Subject | null>(null);
	const [sending, setSending] = useState(false);
	const [failed, setFailed] = useState(false);
	if (asking === null) {
		return (
			<div className="flex flex-wrap gap-2">
				{([0, 1] as const).map((subject) => (
					<Button
						key={letters[subject]}
						size="sm"
						variant="outline"
						onClick={() => {
							setFailed(false);
							setAsking(subject);
						}}
					>
						Send {letters[subject]} now
					</Button>
				))}
			</div>
		);
	}
	const send = async () => {
		setSending(true);
		setFailed(false);
		try {
			await sendSubject({ campaignId: test.campaignId, subject: asking });
		} catch {
			setFailed(true);
		} finally {
			setSending(false);
		}
	};
	return (
		<div className="grid gap-2 border-t pt-3">
			<p>
				End the test and send subject {letters[asking]} to {others(test.rest)}? Delivered copies
				can’t be changed or taken back.
			</p>
			<div className="flex flex-wrap gap-2">
				<Button size="sm" disabled={sending} onClick={() => void send()}>
					{sending ? 'Sending…' : `Send ${letters[asking]} now`}
				</Button>
				<Button size="sm" variant="ghost" disabled={sending} onClick={() => setAsking(null)}>
					Keep testing
				</Button>
			</div>
			{failed ? (
				<p role="alert" className="text-destructive">
					That didn’t work. The test may have just ended; reload the page to see.
				</p>
			) : null}
		</div>
	);
}

/** Each subject with its share opened: a bar each, on the same scale. */
function Results({ test }: { test: SubjectTestReport }) {
	return (
		<ol className="divide-y rounded-lg border">
			{test.subjects.map((subject, index) => {
				const chosen = index === test.chosen;
				const share =
					subject.opened !== null && subject.delivered
						? (subject.opened / subject.delivered) * 100
						: 0;
				return (
					<li key={letters[index]} className="grid gap-3 p-4">
						<div className="flex items-start gap-3">
							<Letter index={index} strong={chosen} />
							<div className="min-w-0 flex-1 text-sm">
								<p className="font-medium text-pretty wrap-break-word">
									<span className="sr-only">Subject {letters[index]}: </span>
									{subject.title}
								</p>
								<p className="text-muted-foreground tabular-nums">
									{subject.delivered === null
										? 'Not enough people have it yet to show numbers'
										: `${countText(subject.opened)} of ${countText(subject.delivered)} opened it`}
								</p>
								{chosen ? (
									<Badge variant="secondary" className="mt-1.5">
										Sent to the rest
									</Badge>
								) : null}
							</div>
							<p className="text-2xl font-semibold tabular-nums">
								{rate(subject.opened, subject.delivered)}
							</p>
						</div>
						<div className="h-2 rounded-full bg-muted" aria-hidden>
							<div
								className={cn(
									'h-full rounded-full',
									chosen ? 'bg-primary' : 'bg-muted-foreground/50'
								)}
								style={{ width: `${share}%` }}
							/>
						</div>
					</li>
				);
			})}
		</ol>
	);
}

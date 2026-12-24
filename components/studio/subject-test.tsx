'use client';

// Testing two subjects (issue 79, design 34 option 1), in the Publish panel's first step: the
// subject field, the second one that opens under it, and the test's two settings. Part of the
// followers, picked at random, get A or B; later the one opened more goes to the rest by itself.
import { PlusIcon, XIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import {
	eachOf,
	minimumTested,
	smallestShare,
	testHours,
	testShares,
	usualTestHours
} from '@/convex/lib/subjects';
import { maxSubjectLength } from '@/convex/lib/templateLimits';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';

export const letters = ['A', 'B'] as const;

/** The second subject, and how the test runs. */
export type SubjectTest = { subject: string; share: number; hours: number };

/** "4 hours", "1 day". */
export const hoursLabel = (hours: number) => (hours === 24 ? '1 day' : `${hours} hours`);

/** The A or B that a subject goes by. */
export function Letter({ index, strong = false }: { index: number; strong?: boolean }) {
	return (
		<span
			aria-hidden
			className={cn(
				'inline-flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold',
				strong && 'border-primary bg-primary text-primary-foreground'
			)}
		>
			{letters[index]}
		</span>
	);
}

/** Who gets what, as one bar: A, B, then those who wait for the winner. */
function SplitBar({ each, rest }: { each: number; rest: number }) {
	const parts = [
		{ label: 'A', people: each, className: 'min-w-14 rounded-s-md bg-primary/15' },
		{ label: 'B', people: each, className: 'min-w-14 bg-primary/15' },
		{ label: 'Winner', people: rest, className: 'min-w-20 rounded-e-md bg-muted' }
	];
	return (
		<ul className="flex gap-0.5 text-center text-xs" aria-label="Who gets what">
			{parts.map((part) => (
				<li
					key={part.label}
					style={{ flexGrow: part.people }}
					className={cn('basis-0 px-1 py-2', part.className)}
				>
					<span className="block font-semibold">{part.label}</span>
					<span className="tabular-nums">{formatCount(part.people)}</span>
				</li>
			))}
		</ul>
	);
}

const waits = testHours.map((hours) => ({ value: String(hours), label: hoursLabel(hours) }));

export function SubjectFields({
	subject,
	onSubject,
	test,
	onTest,
	followers
}: {
	subject: string;
	onSubject: (subject: string) => void;
	/** The test being set up, or null for one subject. */
	test: SubjectTest | null;
	onTest: (test: SubjectTest | null) => void;
	/** Everyone who follows; a send by topic reaches fewer, which the next steps check. */
	followers: number;
}) {
	const smallest = smallestShare(followers);
	// Focus follows the second subject as it opens, and goes back to its button when it's removed.
	const second = useRef<HTMLInputElement>(null);
	const add = useRef<HTMLButtonElement>(null);
	const testing = test !== null;
	const was = useRef(testing);
	useEffect(() => {
		if (was.current === testing) return;
		was.current = testing;
		(testing ? second : add).current?.focus();
	}, [testing]);

	return (
		<>
			<div className="grid gap-3">
				<div className="grid gap-1.5">
					<Label htmlFor="publish-subject">{test ? 'Subject A' : 'Subject'}</Label>
					<div className="flex items-center gap-2">
						{test ? <Letter index={0} /> : null}
						<Input
							id="publish-subject"
							value={subject}
							maxLength={maxSubjectLength}
							onChange={(event) => onSubject(event.target.value)}
						/>
					</div>
				</div>
				{test ? (
					<div className="grid gap-1.5">
						<Label htmlFor="publish-subject-b">Subject B</Label>
						<div className="flex items-center gap-2">
							<Letter index={1} />
							<Input
								ref={second}
								id="publish-subject-b"
								value={test.subject}
								maxLength={maxSubjectLength}
								onChange={(event) => onTest({ ...test, subject: event.target.value })}
							/>
							<Button
								size="icon-sm"
								variant="ghost"
								aria-label="Remove subject B"
								onClick={() => onTest(null)}
							>
								<XIcon />
							</Button>
						</div>
					</div>
				) : smallest === null ? (
					<p className="text-xs text-muted-foreground">
						With {minimumTested} followers or more, you can test two subjects here.
					</p>
				) : (
					<Button
						ref={add}
						size="sm"
						variant="outline"
						className="justify-self-start"
						onClick={() =>
							onTest({
								subject: '',
								share: Math.max(testShares.usual, smallest),
								hours: usualTestHours
							})
						}
					>
						<PlusIcon />
						Test a second subject
					</Button>
				)}
			</div>
			{test ? (
				<TestSettings
					test={test}
					onTest={onTest}
					followers={followers}
					smallest={smallest ?? testShares.max}
				/>
			) : null}
		</>
	);
}

function TestSettings({
	test,
	onTest,
	followers,
	smallest
}: {
	test: SubjectTest;
	onTest: (test: SubjectTest) => void;
	followers: number;
	/** The smallest share that puts enough people on each subject. */
	smallest: number;
}) {
	const each = eachOf(followers, test.share);
	return (
		<div className="grid gap-4 rounded-lg border p-3 text-sm">
			<div className="grid gap-2">
				<div className="flex items-baseline justify-between gap-3">
					{/* With just enough followers there is only one share to choose, so no slider. */}
					{smallest < testShares.max ? (
						<Label htmlFor="publish-test-share">Test on</Label>
					) : (
						<span className="font-medium">Test on</span>
					)}
					<span className="text-muted-foreground tabular-nums">{test.share}% of followers</span>
				</div>
				{smallest < testShares.max ? (
					<input
						id="publish-test-share"
						type="range"
						min={smallest}
						max={testShares.max}
						step={testShares.step}
						value={test.share}
						aria-valuetext={`${test.share}% of followers`}
						onChange={(event) => onTest({ ...test, share: Number(event.target.value) })}
						className="h-6 w-full cursor-pointer accent-primary"
					/>
				) : null}
				<SplitBar each={each} rest={followers - each * 2} />
			</div>
			<div className="flex items-center justify-between gap-3">
				<Label htmlFor="publish-test-hours">Choose the winner after</Label>
				<Select
					items={waits}
					value={String(test.hours)}
					onValueChange={(next) => next && onTest({ ...test, hours: Number(next) })}
				>
					<SelectTrigger id="publish-test-hours" size="sm">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{waits.map((wait) => (
							<SelectItem key={wait.value} value={wait.value}>
								{wait.label}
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
	);
}

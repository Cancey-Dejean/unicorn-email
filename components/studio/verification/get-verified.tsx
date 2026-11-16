'use client';

// Get verified (issue 65), from the chosen design (16, option 2, "Three steps"): your website,
// prove it's yours, Unicorn Email reviews it. Each step says whether it's done, and only the
// step you're on is open. Only an owner or admin can ask; others see where it stands.
import { useAction, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import {
	BadgeCheckIcon,
	CheckIcon,
	CircleDashedIcon,
	CircleXIcon,
	HourglassIcon,
	LoaderCircleIcon,
	RefreshCwIcon,
	SearchXIcon,
	type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { VerifiedMark } from '@/components/verified-mark';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { cn } from '@/lib/utils';
import { useStudioPublisher } from '../lists/use-studio-publisher';
import { Proof } from './proof';

type Step = 'start' | 'added' | 'checking' | 'missing' | 'review' | 'verified' | 'declined';

const stepLook: Record<Step, { label: string; icon: LucideIcon; tone: string }> = {
	start: { label: 'Not verified', icon: CircleDashedIcon, tone: 'text-muted-foreground' },
	added: { label: 'Waiting for the record', icon: CircleDashedIcon, tone: 'text-muted-foreground' },
	checking: { label: 'Checking…', icon: LoaderCircleIcon, tone: 'text-muted-foreground' },
	missing: {
		label: 'Record not found yet',
		icon: SearchXIcon,
		tone: 'text-amber-700 dark:text-amber-400'
	},
	review: {
		label: 'Waiting for review',
		icon: HourglassIcon,
		tone: 'text-amber-700 dark:text-amber-400'
	},
	verified: {
		label: 'Verified',
		icon: BadgeCheckIcon,
		tone: 'text-emerald-700 dark:text-emerald-400'
	},
	declined: { label: 'Not approved', icon: CircleXIcon, tone: 'text-destructive' }
};

/** Which numbered step is open; past it, the steps are done. */
const openStep = (step: Step) =>
	step === 'start' || step === 'declined'
		? 1
		: step === 'added' || step === 'checking' || step === 'missing'
			? 2
			: step === 'review'
				? 3
				: 4;

const benefits = [
	'Your sends go out straight away, without waiting for review.',
	'Readers see a verified mark beside your name, so they know it’s really you.'
];

const formatDay = (time: number) =>
	new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function GetVerified() {
	const publisher = useStudioPublisher();
	if (publisher === undefined) return <Loading />;
	if (publisher === null) {
		return (
			<p className="mx-auto max-w-2xl p-4 text-sm text-muted-foreground md:p-6">
				Verification is for publishers. Apply to publish first.
			</p>
		);
	}
	return <Steps publisherId={publisher._id} />;
}

function Loading() {
	return (
		<div className="mx-auto grid max-w-2xl gap-3 p-4 md:p-6" aria-busy="true">
			<output className="sr-only">Loading…</output>
			<Skeleton className="h-7 w-48" />
			<Skeleton className="h-16 w-full" />
			<Skeleton className="h-16 w-full" />
			<Skeleton className="h-16 w-full" />
		</div>
	);
}

function Steps({ publisherId }: { publisherId: Id<'publishers'> }) {
	const state = useQuery(api.verification.mine, { publisherId });
	const ask = useMutation(api.verification.ask);
	const check = useAction(api.verification.check);
	const [checking, setChecking] = useState(false);
	const [website, setWebsite] = useState('');
	const [problem, setProblem] = useState<string | null>(null);

	if (state === undefined) return <Loading />;
	const { request, canAsk } = state;

	const step: Step =
		state.verifiedAt !== undefined
			? 'verified'
			: checking
				? 'checking'
				: request === null
					? 'start'
					: request.status === 'declined'
						? 'declined'
						: request.status === 'found'
							? 'review'
							: request.checkedAt === undefined
								? 'added'
								: 'missing';
	const current = openStep(step);
	const domain = request?.domain ?? state.domain;

	const onAsk = async (event: React.FormEvent) => {
		event.preventDefault();
		setProblem(null);
		try {
			await ask({ publisherId, website: state.domain === null ? website : undefined });
		} catch (error) {
			setProblem(
				error instanceof ConvexError && (error.data as { code?: string }).code === 'INVALID'
					? 'Enter your website’s address, like yourshop.com.'
					: 'That didn’t go through. Try again.'
			);
		}
	};

	const onCheck = async () => {
		setProblem(null);
		setChecking(true);
		try {
			await check({ publisherId });
		} catch (error) {
			setProblem(
				error instanceof ConvexError && (error.data as { code?: string }).code === 'RATE_LIMITED'
					? 'That’s a lot of checks. Wait a few minutes, then try again.'
					: 'The check didn’t go through. Try again.'
			);
		} finally {
			setChecking(false);
		}
	};

	const sections = [
		{
			n: 1,
			title: 'Your website',
			done: domain ?? '',
			body: (
				<form className="grid gap-3 text-sm" onSubmit={onAsk}>
					{step === 'declined' && request?.reason ? (
						<p className="text-destructive">
							Not approved last time: {request.reason}. Check the website is yours, then try again.
						</p>
					) : null}
					{state.domain === null ? (
						<div className="grid gap-1.5">
							<Label htmlFor="verify-website">Your website</Label>
							<Input
								id="verify-website"
								inputMode="url"
								autoComplete="url"
								placeholder="yourshop.com"
								value={website}
								onChange={(e) => setWebsite(e.target.value)}
								disabled={!canAsk}
								className="max-w-sm"
							/>
						</div>
					) : (
						<p>
							We’ll check that {state.name} owns <span className="font-medium">{state.domain}</span>
							, the website you applied with.
						</p>
					)}
					<ul className="list-disc space-y-1 ps-5 text-muted-foreground">
						{benefits.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
					{canAsk ? (
						<Button type="submit" className="self-start">
							Continue
						</Button>
					) : (
						<p className="text-muted-foreground">Only an owner or admin of {state.name} can ask.</p>
					)}
				</form>
			)
		},
		{
			n: 2,
			title: 'Prove it’s yours',
			// A publisher an admin verified directly has no proof to describe.
			done: request?.foundBy === 'meta' ? 'Meta tag found' : request?.foundBy ? 'Record found' : '',
			body:
				request && domain ? (
					<div className="grid gap-4">
						<Proof domain={domain} token={request.token} />
						{step === 'missing' ? (
							<output className="block text-sm text-amber-700 dark:text-amber-400">
								We couldn’t find it yet. DNS changes can take up to an hour; try again soon.
							</output>
						) : null}
						{canAsk ? (
							<Button className="self-start" disabled={checking} onClick={onCheck}>
								<RefreshCwIcon className={checking ? 'motion-safe:animate-spin' : ''} />
								{checking ? 'Checking…' : 'Check the record'}
							</Button>
						) : null}
					</div>
				) : null
		},
		{
			n: 3,
			title: 'Unicorn Email reviews it',
			done:
				request?.decidedAt !== undefined
					? `Verified on ${formatDay(request.decidedAt)}`
					: state.verifiedAt !== undefined
						? `Verified on ${formatDay(state.verifiedAt)}`
						: 'Verified',
			body: (
				<p className="text-sm">
					We found it. An admin usually decides within a day; you’ll see the result here.
				</p>
			)
		}
	];
	const look = stepLook[step];

	return (
		<div className="mx-auto grid max-w-2xl gap-4 p-4 md:p-6">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="flex items-center gap-1.5 text-xl font-semibold">
					{state.name}
					{step === 'verified' ? <VerifiedMark className="size-5" /> : null}
				</h2>
				<Badge variant="outline" className={cn('gap-1', look.tone)}>
					<look.icon className={cn(step === 'checking' && 'motion-safe:animate-spin')} />
					{look.label}
				</Badge>
			</div>
			{step === 'verified' ? (
				<p className="text-sm text-muted-foreground">
					Your sends go out without waiting for review, and readers see the mark beside your name.
				</p>
			) : null}
			{problem ? (
				<p role="alert" className="text-sm text-destructive">
					{problem}
				</p>
			) : null}
			<ol className="grid gap-3">
				{sections.map((section) => {
					const done = current > section.n;
					const open = current === section.n;
					return (
						<li
							key={section.n}
							aria-current={open ? 'step' : undefined}
							className={cn('rounded-lg border', open && 'ring-1 ring-ring/30')}
						>
							<div className="flex items-center gap-3 p-4">
								<span
									className={cn(
										'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-medium',
										done && 'border-transparent bg-primary text-primary-foreground'
									)}
								>
									{done ? <CheckIcon className="size-4" aria-label="Done" /> : section.n}
								</span>
								<h2 className="flex-1 font-medium">{section.title}</h2>
								{done ? (
									<span className="truncate text-sm text-muted-foreground">{section.done}</span>
								) : null}
							</div>
							{open && section.body ? <div className="border-t p-4">{section.body}</div> : null}
						</li>
					);
				})}
			</ol>
		</div>
	);
}

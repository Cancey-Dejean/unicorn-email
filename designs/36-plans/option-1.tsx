'use client';

// 36 Plans, limits and billing · Option 1: Three plans side by side
//
// Three fixed plans, each with its own followers, sends and seats, under what the brand has used
// so far. The bill is the same every month and the plans are easy to compare. The price is the
// jump: a brand that runs out of one thing has to buy more of all three. At a limit the send
// waits, and nothing is charged unless the owner moves up.
//
// Mobbin references (researched through the Mobbin MCP):
// - Jasper — https://mobbin.com/screens/bfd8e944-973b-4452-8552-7ffe9dfffc82
//   Taken: what is used of each limit first, and the plans right below on the same page.
// - Kajabi — https://mobbin.com/screens/328744fa-7f77-4991-a1bb-ac62d6ce1bfd
//   Taken: a bar for every limit, with what remains in words and the full ones in red.
// - Proton — https://mobbin.com/screens/a2e721e7-315b-4555-bfb8-229ab8be1b01
//   Taken: at a limit, the way to go on without paying is offered beside the upgrade.
import { CheckIcon, InfoIcon } from 'lucide-react';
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
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger
} from '@/components/ui/popover';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
import { Meter } from './parts/meter';
import { Payment, PlanPage } from './parts/page';
import { PublishStop, Way } from './parts/publish-stop';
import {
	formatCount,
	kindInfo,
	kinds,
	price,
	resets,
	restOfMonth,
	used,
	type Limits
} from './parts/usage';

type Plan = { name: string; for: string; monthly: number; limits: Limits };

const plans: Plan[] = [
	{
		name: 'Starter',
		for: 'Trying it out',
		monthly: 0,
		limits: { followers: 1000, sends: 4, seats: 1 }
	},
	{
		name: 'Studio',
		for: 'A brand that writes every week',
		monthly: 29,
		limits: { followers: 25000, sends: 12, seats: 5 }
	},
	{
		name: 'Brand',
		for: 'A team with a large following',
		monthly: 99,
		limits: { followers: 100000, sends: 40, seats: 15 }
	}
];

type View = 'plan' | 'limit' | 'member';
const views: { value: View; label: string }[] = [
	{ value: 'plan', label: 'Plan' },
	{ value: 'limit', label: 'Out of sends' },
	{ value: 'member', label: 'Not the owner' }
];

/** Why a plan is too small for what the brand has now, or null. */
function tooSmall({ limits }: Plan) {
	const over = [
		used.followers > limits.followers && `${formatCount(used.followers)} followers`,
		used.seats > limits.seats && `${used.seats} seats in use`
	].filter(Boolean);
	return over.length > 0 ? `You have ${over.join(' and ')}.` : null;
}

export default function ThreePlans() {
	const [view, setView] = useState<View>('plan');
	const [current, setCurrent] = useState(plans[1]);
	const [next, setNext] = useState<Plan | null>(null);
	/** A smaller plan already chosen, which starts on the 1st. */
	const [later, setLater] = useState<Plan | null>(null);
	const [done, setDone] = useState<string | null>(null);
	const show = (to: View) => {
		setDone(null);
		setCurrent(plans[1]);
		setLater(null);
		setView(to);
	};
	const member = view === 'member';
	return (
		<>
			<Controls value={view} onChange={show} views={views} />
			{view === 'limit' ? (
				<PublishStop
					title="You’ve used all 12 sends this month"
					description="This promotion is saved. Nothing is sent or charged until you choose."
					done={done}
					onBack={() => show('plan')}
				>
					<div className="grid gap-2">
						<Way
							title={`Wait until ${resets}`}
							action={
								<Button
									size="sm"
									variant="outline"
									onClick={() =>
										setDone(`Scheduled for ${resets} at 9:00 AM, as one of November’s 12 sends.`)
									}
								>
									Schedule
								</Button>
							}
						>
							It goes out that morning at 9:00, as one of November’s 12 sends.
						</Way>
						<Way
							title={`Move up to Brand, ${price(99)} a month`}
							action={
								<Button
									size="sm"
									onClick={() => setDone('You’re on Brand. Press Publish again to send this one.')}
								>
									Move up
								</Button>
							}
						>
							40 sends a month. {price(restOfMonth(99 - 29))} now for the rest of October.
						</Way>
					</div>
				</PublishStop>
			) : (
				<PlanPage member={member}>
					<section aria-labelledby="usage" className="grid gap-4">
						<div className="grid gap-1">
							<h2 id="usage" className="text-lg font-semibold">
								You’re on {current.name}
							</h2>
							<p className="text-sm text-muted-foreground">
								{member
									? 'Shared by everyone on the team.'
									: 'We’ll email you when any of these is four fifths used.'}
							</p>
						</div>
						{later ? (
							<output className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
								You move down to {later.name} on {resets}.
								<Button size="sm" variant="outline" onClick={() => setLater(null)}>
									Stay on {current.name}
								</Button>
							</output>
						) : null}
						<div className="grid gap-6 rounded-lg border p-4 @2xl/main:grid-cols-3">
							{kinds.map((kind) => (
								<Meter
									key={kind}
									label={kindInfo[kind].label}
									count={used[kind]}
									limit={current.limits[kind]}
								>
									{kindInfo[kind].what}
								</Meter>
							))}
						</div>
						<p className="text-sm text-muted-foreground">
							People can always follow you, whatever your plan. Past the limit your next send waits
							until you move up.
						</p>
					</section>
					{member ? null : (
						<>
							<section aria-labelledby="plans" className="grid gap-4">
								<h2 id="plans" className="text-lg font-semibold">
									Plans
								</h2>
								<ul className="grid gap-3 @3xl/main:grid-cols-3">
									{plans.map((plan) => (
										<PlanCard
											key={plan.name}
											plan={plan}
											current={plan === current}
											up={plan.monthly > current.monthly}
											chosen={plan === later}
											onChoose={() => setNext(plan)}
										/>
									))}
								</ul>
							</section>
							<Payment>
								{price((later ?? current).monthly)} on {resets}, then every month.
							</Payment>
						</>
					)}
					<ChangePlan
						from={current}
						to={next}
						onClose={() => setNext(null)}
						onConfirm={() => {
							if (next && next.monthly > current.monthly) {
								setCurrent(next);
								setLater(null);
							} else setLater(next);
							setNext(null);
						}}
					/>
				</PlanPage>
			)}
		</>
	);
}

function PlanCard({
	plan,
	current,
	up,
	chosen,
	onChoose
}: {
	plan: Plan;
	current: boolean;
	up: boolean;
	/** It starts on the 1st. */
	chosen: boolean;
	onChoose: () => void;
}) {
	const why = current ? null : tooSmall(plan);
	const { followers, sends, seats } = plan.limits;
	return (
		<li
			className={cn(
				'flex flex-col gap-4 rounded-lg border p-4 text-sm',
				current && 'border-primary bg-accent/50'
			)}
		>
			<div className="grid gap-1">
				<div className="flex min-h-6 items-center justify-between gap-2">
					<div className="flex items-center gap-1">
						<h3 className="text-base font-semibold">{plan.name}</h3>
						{why ? (
							<Popover>
								<PopoverTrigger
									render={
										<Button
											variant="ghost"
											size="icon-xs"
											className="text-muted-foreground"
											aria-label={`Why you can’t move to ${plan.name}`}
										/>
									}
								>
									<InfoIcon />
								</PopoverTrigger>
								<PopoverContent align="start" className="w-64 gap-1">
									<PopoverTitle>Too small for you now</PopoverTitle>
									<PopoverDescription>{why}</PopoverDescription>
								</PopoverContent>
							</Popover>
						) : null}
					</div>
					{current ? <Badge>Your plan</Badge> : null}
				</div>
				<p className="text-muted-foreground">{plan.for}</p>
				<p className="mt-2">
					<span className="text-2xl font-semibold tabular-nums">{price(plan.monthly)}</span>{' '}
					<span className="text-muted-foreground">a month</span>
				</p>
			</div>
			<ul className="grid gap-2">
				{[
					`${formatCount(followers)} followers`,
					`${sends} sends a month`,
					seats === 1 ? '1 seat, yours' : `${seats} team seats`
				].map((line) => (
					<li key={line} className="flex gap-2">
						<CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						{line}
					</li>
				))}
			</ul>
			{current ? null : (
				<Button
					className="mt-auto"
					variant={up ? 'default' : 'outline'}
					disabled={why !== null || chosen}
					onClick={onChoose}
				>
					{chosen ? `Starts ${resets}` : `Move ${up ? 'up' : 'down'} to ${plan.name}`}
				</Button>
			)}
		</li>
	);
}

function ChangePlan({
	from,
	to,
	onClose,
	onConfirm
}: {
	from: Plan;
	to: Plan | null;
	onClose: () => void;
	onConfirm: () => void;
}) {
	const up = to !== null && to.monthly > from.monthly;
	return (
		<Dialog open={to !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				{to ? (
					<>
						<DialogHeader>
							<DialogTitle>
								Move {up ? 'up' : 'down'} to {to.name}?
							</DialogTitle>
							<DialogDescription>
								{up
									? `It starts now. You pay ${price(restOfMonth(to.monthly - from.monthly))} for the rest of October, then ${price(to.monthly)} on the 1st of each month.`
									: `It starts ${resets}. Until then you keep everything in ${from.name}.`}
							</DialogDescription>
						</DialogHeader>
						<DialogFooter>
							<Button variant="outline" onClick={onClose}>
								Stay on {from.name}
							</Button>
							<Button onClick={onConfirm}>
								{up ? 'Continue to payment' : `Move down on ${resets}`}
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

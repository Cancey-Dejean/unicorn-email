'use client';

// The studio's Plan page (issue 78, design 36 option 1): what is used of each limit, then the
// three plans side by side. Everyone on the team sees what is used; the owner also sees the plans
// and can move to a smaller one from the 1st. No payment service is connected yet, so moving up
// is shown but can't be done here.
import type { FunctionReturnType } from 'convex/server';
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
import type { api } from '@/convex/_generated/api';
import { isLarger, planIds, plans, tooSmallFor, type PlanId } from '@/convex/lib/plans';
import { price, startLabel, whyTooSmall } from '@/lib/plans';
import { formatCount } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { Meter } from './meter';

export type Usage = NonNullable<FunctionReturnType<typeof api.plans.usage>>;

/** Resolves to null once done, or to what to say when it was refused. */
type Outcome = Promise<string | null>;

const people = (n: number) => (n === 1 ? '1 person' : `${n} people`);
const waiting = (n: number) => (n === 1 ? '1 waiting invite' : `${n} waiting invites`);

export function PlanView({
	usage,
	onMoveDown,
	onStay
}: {
	usage: Usage;
	onMoveDown: (plan: PlanId) => Outcome;
	onStay: () => Outcome;
}) {
	const { youOwn, next, members, invites } = usage;
	const { name, limits } = plans[usage.plan];
	const resets = startLabel(usage.resetsAt);
	const [choosing, setChoosing] = useState<PlanId | null>(null);
	const [busy, setBusy] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);

	const run = async (action: Outcome) => {
		setBusy(true);
		const refused = await action;
		setRefusal(refused);
		setBusy(false);
		return refused === null;
	};

	return (
		<div className="@container/plan mx-auto w-full max-w-5xl p-4 lg:p-6">
			<div className="grid gap-8">
				{youOwn ? null : (
					<p className="rounded-lg border bg-muted/40 p-3 text-sm">
						Only the owner can change the plan or see payments.
						{usage.ownerName ? ` Yours is ${usage.ownerName}.` : null}
					</p>
				)}
				<section aria-labelledby="plan-usage" className="grid gap-4">
					<div className="grid gap-1">
						<h2 id="plan-usage" className="text-lg font-semibold">
							You’re on {name}
						</h2>
						<p className="text-sm text-muted-foreground">
							{youOwn
								? 'We’ll email you when any of these is four fifths used.'
								: 'Shared by everyone on the team.'}
						</p>
					</div>
					{next ? (
						<div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
							<output>
								You move down to {plans[next.plan].name} on {startLabel(next.at)}.
							</output>
							{youOwn ? (
								<Button
									size="sm"
									variant="outline"
									disabled={busy}
									onClick={() => void run(onStay())}
								>
									Stay on {name}
								</Button>
							) : null}
						</div>
					) : null}
					{refusal && !choosing ? (
						<p role="alert" className="text-sm text-destructive">
							{refusal}
						</p>
					) : null}
					<div className="grid gap-6 rounded-lg border p-4 @2xl/plan:grid-cols-3">
						<Meter label="Followers" count={usage.followers} limit={limits.followers}>
							Everyone who follows you now.
						</Meter>
						<Meter label="Sends this month" count={usage.sends} limit={limits.sends}>
							One send is one promotion to your followers, scheduled ones too. Test sends don’t
							count. Starts again {resets}, UTC.
						</Meter>
						<Meter label="Team seats" count={members + invites} limit={limits.seats}>
							{invites > 0 ? `${people(members)} and ${waiting(invites)}.` : `${people(members)}.`}
						</Meter>
					</div>
					<p className="text-sm text-muted-foreground">
						People can always follow you, whatever your plan. Past the limit your next send waits
						until you move up.
					</p>
				</section>
				{youOwn ? (
					<>
						<section aria-labelledby="plan-list" className="grid gap-4">
							<h2 id="plan-list" className="text-lg font-semibold">
								Plans
							</h2>
							<ul className="grid gap-3 @3xl/plan:grid-cols-3">
								{planIds.map((id) => (
									<PlanCard
										key={id}
										id={id}
										usage={usage}
										onChoose={() => {
											setRefusal(null);
											setChoosing(id);
										}}
									/>
								))}
							</ul>
						</section>
						<section
							aria-labelledby="plan-payment"
							className="grid gap-0.5 rounded-lg border p-4 text-sm"
						>
							<h2 id="plan-payment" className="font-medium">
								Payment
							</h2>
							<p className="text-muted-foreground">
								Paying for a plan isn’t set up yet, so nothing is charged and you can’t move up
								here.
							</p>
						</section>
					</>
				) : null}
			</div>
			<Dialog open={choosing !== null} onOpenChange={(open) => !open && setChoosing(null)}>
				<DialogContent>
					{choosing ? (
						<>
							<DialogHeader>
								<DialogTitle>Move down to {plans[choosing].name}?</DialogTitle>
								<DialogDescription>
									It starts {resets}. Until then you keep everything in {name}, but new invites must
									fit {plans[choosing].name}’s seats.
								</DialogDescription>
							</DialogHeader>
							{refusal ? (
								<p role="alert" className="text-sm text-destructive">
									{refusal}
								</p>
							) : null}
							<DialogFooter>
								<Button variant="outline" onClick={() => setChoosing(null)}>
									Stay on {name}
								</Button>
								<Button
									disabled={busy}
									onClick={() =>
										void run(onMoveDown(choosing)).then((done) => {
											if (done) setChoosing(null);
										})
									}
								>
									Move down on {resets}
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>
		</div>
	);
}

/** Why the owner can't move to a plan, or null when they can. */
function whyNot(id: PlanId, usage: Usage) {
	const held = {
		followers: usage.followers,
		seats: usage.members + usage.invites,
		scheduled: usage.scheduled
	};
	const kinds = tooSmallFor(id, held);
	if (kinds.length > 0) return { title: 'Too small for you now', text: whyTooSmall(kinds, held) };
	return isLarger(id, usage.plan)
		? { title: 'Not available yet', text: 'Paying for a plan isn’t set up yet.' }
		: null;
}

function PlanCard({ id, usage, onChoose }: { id: PlanId; usage: Usage; onChoose: () => void }) {
	const plan = plans[id];
	const { followers, sends, seats } = plan.limits;
	const current = id === usage.plan;
	/** Already chosen, to start on the 1st. */
	const chosen = usage.next?.plan === id;
	const why = current || chosen ? null : whyNot(id, usage);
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
									<PopoverTitle>{why.title}</PopoverTitle>
									<PopoverDescription>{why.text}</PopoverDescription>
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
						<CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						{line}
					</li>
				))}
			</ul>
			{current ? null : (
				<Button
					className="mt-auto"
					variant={isLarger(id, usage.plan) ? 'default' : 'outline'}
					disabled={why !== null || chosen}
					onClick={onChoose}
				>
					{chosen
						? `Starts ${startLabel(usage.resetsAt)}`
						: `Move ${isLarger(id, usage.plan) ? 'up' : 'down'} to ${plan.name}`}
				</Button>
			)}
		</li>
	);
}

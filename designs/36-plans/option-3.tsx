'use client';

// 36 Plans, limits and billing · Option 3: Free to start, add what you need
//
// Every brand has the same free allowance and buys more followers, sends or seats separately, a
// step at a time. A brand pays only for what it runs out of, and can add it at the moment it runs
// out, even for one month. The price is three things to watch instead of one, and a bill that is
// the hardest of the three to guess before starting.
//
// Mobbin references (researched through the Mobbin MCP):
// - MagicPath — https://mobbin.com/screens/e8e3bf36-4fc4-4cf4-8417-4c37177470ad
//   Taken: minus and plus beside each extra, what one step holds and costs, and the sum below.
// - Tailscale — https://mobbin.com/screens/79594632-a8ef-4309-a9ce-e779c6c38ea5
//   Taken: the total a month and when it next renews side by side, beside the quantities.
// - Vimeo — https://mobbin.com/screens/32dff193-47e3-4f84-a606-f5e4455d443d
//   Taken: adding more in a small dialog where it ran out, with today's amount apart from later's.
import { MinusIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { Meter } from './parts/meter';
import { Payment, PlanPage } from './parts/page';
import { PublishStop, Way } from './parts/publish-stop';
import {
	formatCount,
	kindInfo,
	kinds,
	owner,
	price,
	resets,
	restOfMonth,
	used,
	type Kind,
	type Limits
} from './parts/usage';

const free: Limits = { followers: 1000, sends: 4, seats: 2 };
/** One step of each, and what it costs a month. */
const steps: Record<Kind, { adds: number; monthly: number; one: string }> = {
	followers: { adds: 5000, monthly: 8, one: '5,000 followers' },
	sends: { adds: 4, monthly: 5, one: '4 sends' },
	seats: { adds: 1, monthly: 6, one: '1 seat' }
};
const start: Limits = { followers: 4, sends: 2, seats: 3 };

const limitFor = (kind: Kind, extra: number) => free[kind] + extra * steps[kind].adds;
const totalOf = (extra: Limits) =>
	kinds.reduce((sum, kind) => sum + extra[kind] * steps[kind].monthly, 0);
const same = (a: Limits, b: Limits) => kinds.every((kind) => a[kind] === b[kind]);

type View = 'plan' | 'limit' | 'asking' | 'member';
const views: { value: View; label: string }[] = [
	{ value: 'plan', label: 'Plan' },
	{ value: 'limit', label: 'Out of sends' },
	{ value: 'asking', label: 'Designer' },
	{ value: 'member', label: 'Not owner' }
];

export default function AddWhatYouNeed() {
	const [view, setView] = useState<View>('plan');
	const [saved, setSaved] = useState(start);
	const [extra, setExtra] = useState(start);
	const [done, setDone] = useState<string | null>(null);
	const show = (to: View) => {
		setDone(null);
		setSaved(start);
		setExtra(start);
		setView(to);
	};
	const controls = <Controls value={view} onChange={show} views={views} />;

	if (view === 'limit' || view === 'asking') {
		const asks = view === 'asking';
		return (
			<>
				{controls}
				<PublishStop
					key={view}
					title="You’ve used all 12 sends this month"
					description={
						asks
							? `This promotion is saved. Only ${owner}, the owner, can add more.`
							: 'This promotion is saved. Nothing is sent or charged until you choose.'
					}
					done={done}
					onBack={() => show('plan')}
				>
					<div className="grid gap-2">
						{asks ? (
							<Way
								title="Ask for 4 more"
								action={
									<Button
										size="sm"
										onClick={() =>
											setDone(`Asked ${owner}. We’ll email you when there are more sends.`)
										}
									>
										Ask
									</Button>
								}
							>
								We’ll email {owner} which promotion is waiting.
							</Way>
						) : (
							<>
								<Way
									title={`4 more for October, ${price(5)}`}
									action={
										<Button
											size="sm"
											onClick={() => setDone('4 sends added for October. Press Publish again.')}
										>
											Add once
										</Button>
									}
								>
									Paid today. From {resets} you’re back to 12.
								</Way>
								<Way
									title={`4 more every month, ${price(5)}`}
									action={
										<Button
											size="sm"
											variant="outline"
											onClick={() => setDone('You have 16 sends a month. Press Publish again.')}
										>
											Add for good
										</Button>
									}
								>
									{price(restOfMonth(5))} for the rest of October, then {price(65)} a month in all.
								</Way>
							</>
						)}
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
					</div>
				</PublishStop>
			</>
		);
	}

	const member = view === 'member';
	const changed = !same(extra, saved);
	// What was added starts today; what was taken away stops on the 1st.
	const today = kinds.reduce(
		(sum, kind) => sum + restOfMonth(Math.max(0, extra[kind] - saved[kind]) * steps[kind].monthly),
		0
	);
	return (
		<>
			{controls}
			<PlanPage member={member}>
				<div className="grid items-start gap-6 @3xl/main:grid-cols-[1fr_18rem]">
					<section aria-labelledby="have" className="grid gap-4">
						<div className="grid gap-1">
							<h2 id="have" className="text-lg font-semibold">
								What you have
							</h2>
							<p className="text-sm text-muted-foreground">
								Free for everyone: {formatCount(free.followers)} followers, {free.sends} sends a
								month and {free.seats} seats.{member ? '' : ' Add to any of them on its own.'}
							</p>
						</div>
						<ul className="divide-y rounded-lg border">
							{kinds.map((kind) => (
								<li key={kind} className="grid gap-4 p-4">
									<Meter
										label={kindInfo[kind].label}
										count={used[kind]}
										limit={limitFor(kind, Math.max(extra[kind], saved[kind]))}
									>
										{kindInfo[kind].what}
									</Meter>
									{member ? null : (
										<Stepper
											kind={kind}
											extra={extra[kind]}
											onChange={(value) => setExtra((all) => ({ ...all, [kind]: value }))}
										/>
									)}
								</li>
							))}
						</ul>
						<p className="text-sm text-muted-foreground">
							People can always follow you. Past your limit your next send waits until you add more.
						</p>
					</section>
					{member ? null : (
						<section
							aria-labelledby="total"
							className="grid gap-4 rounded-lg border p-4 text-sm @3xl/main:sticky @3xl/main:top-6"
						>
							<h2 id="total" className="font-semibold">
								Each month
							</h2>
							<dl className="grid gap-2 tabular-nums">
								<Line label="Free allowance">{price(0)}</Line>
								{kinds.map((kind) => (
									<Line
										key={kind}
										label={
											extra[kind] === 0
												? `No extra ${kind}`
												: `${formatCount(extra[kind] * steps[kind].adds)} ${extra[kind] * steps[kind].adds === 1 ? 'seat' : kind}`
										}
									>
										{price(extra[kind] * steps[kind].monthly)}
									</Line>
								))}
							</dl>
							<output className="grid gap-1 border-t pt-4">
								<span className="flex items-baseline justify-between gap-2">
									<span className="font-medium">Total</span>
									<span className="text-2xl font-semibold tabular-nums">
										{price(totalOf(extra))}
									</span>
								</span>
								<span className="text-muted-foreground">
									{!changed
										? `Next on ${resets}.`
										: today > 0
											? `${price(today)} today for the rest of October. Was ${price(totalOf(saved))}.`
											: `From ${resets}. Was ${price(totalOf(saved))}.`}
								</span>
							</output>
							<div className="grid gap-2">
								<Button disabled={!changed} onClick={() => setSaved(extra)}>
									{today > 0 ? 'Continue to payment' : 'Save'}
								</Button>
								{changed ? (
									<Button variant="ghost" onClick={() => setExtra(saved)}>
										Undo
									</Button>
								) : null}
							</div>
						</section>
					)}
				</div>
				{member ? null : (
					<Payment>
						{price(totalOf(saved))} on {resets}, then every month.
					</Payment>
				)}
			</PlanPage>
		</>
	);
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="flex justify-between gap-3">
			<dt className="text-muted-foreground">{label}</dt>
			<dd>{children}</dd>
		</div>
	);
}

function Stepper({
	kind,
	extra,
	onChange
}: {
	kind: Kind;
	extra: number;
	onChange: (extra: number) => void;
}) {
	const { one, monthly } = steps[kind];
	// Followers and seats in use can't be given up; sends start again each month.
	const inUse = kind !== 'sends' && limitFor(kind, extra - 1) < used[kind];
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 text-sm">
			<p className="text-muted-foreground">
				{one} more, {price(monthly)} a month
				{inUse ? (
					<span className="block text-xs">One fewer wouldn’t hold what you have now.</span>
				) : null}
			</p>
			<div className="flex items-center gap-2">
				<Button
					size="icon-sm"
					variant="outline"
					aria-label={`Take away ${one}`}
					disabled={extra === 0 || inUse}
					onClick={() => onChange(extra - 1)}
				>
					<MinusIcon />
				</Button>
				<output className="w-6 text-center font-medium tabular-nums">{extra}</output>
				<Button
					size="icon-sm"
					variant="outline"
					aria-label={`Add ${one}`}
					onClick={() => onChange(extra + 1)}
				>
					<PlusIcon />
				</Button>
			</div>
		</div>
	);
}

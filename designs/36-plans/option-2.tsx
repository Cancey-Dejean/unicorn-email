'use client';

// 36 Plans, limits and billing · Option 2: One price that follows your followers
//
// There is one plan. Its price depends only on how many people follow the brand; sends and seats
// are the same generous number for everyone. The price moves by itself as the brand grows, up to a
// most the owner sets. Nothing to compare or choose, and nobody is stopped for growing. The price
// is a bill that can change, and a brand that rarely writes pays the same as one that writes daily.
//
// Mobbin references (researched through the Mobbin MCP):
// - ManyChat — https://mobbin.com/screens/904d49ff-b2b2-4e0d-8a64-d3097cf6b59e
//   Taken: a price set by the size of the audience, and the owner's own limit on how far it goes.
// - Seline — https://mobbin.com/screens/63d576de-38cd-4246-9971-a73d8cb57d71
//   Taken: one plan with a slider, the size and the price in large type above it.
// - Amplitude — https://mobbin.com/screens/ddb6e909-526f-418f-b998-21e2a3dd97f8
//   Taken: what you have now said right under the slider, so the choice has a reference.
import { TrendingUpIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
import { Meter } from './parts/meter';
import { Payment, PlanPage } from './parts/page';
import { PublishStop, Way } from './parts/publish-stop';
import { formatCount, kindInfo, price, resets, used } from './parts/usage';

/** What each size costs. Everyone gets the same sends and seats. */
const sizes = [
	{ upTo: 1000, monthly: 0 },
	{ upTo: 5000, monthly: 15 },
	{ upTo: 10000, monthly: 25 },
	{ upTo: 25000, monthly: 45 },
	{ upTo: 50000, monthly: 79 },
	{ upTo: 100000, monthly: 139 }
];
const everyone = { sends: 30, seats: 10 };
const sizeFor = (followers: number) => sizes.findIndex((size) => followers <= size.upTo);

type View = 'plan' | 'growing' | 'most' | 'member';
const views: { value: View; label: string }[] = [
	{ value: 'plan', label: 'Plan' },
	{ value: 'growing', label: 'Grew' },
	{ value: 'most', label: 'At your most' },
	{ value: 'member', label: 'Not owner' }
];

export default function FollowsYourFollowers() {
	const [view, setView] = useState<View>('plan');
	const [most, setMost] = useState(4);
	const [saved, setSaved] = useState(4);
	const [done, setDone] = useState<string | null>(null);
	const show = (to: View) => {
		setDone(null);
		setMost(4);
		setSaved(4);
		setView(to);
	};
	const followers = view === 'growing' ? 25140 : used.followers;
	const at = sizeFor(followers);
	const size = sizes[at];
	const member = view === 'member';

	if (view === 'most') {
		return (
			<>
				<Controls value={view} onChange={show} views={views} />
				<PublishStop
					title="You’ve grown past the most you set"
					description="50,212 people follow you, and you set your most at 50,000. This promotion is saved."
					done={done}
					onBack={() => show('plan')}
				>
					<div className="grid gap-2">
						<Way
							title="Raise it to 100,000 followers"
							action={
								<Button
									size="sm"
									onClick={() => setDone('Your most is now 100,000. Press Publish again to send.')}
								>
									Raise it
								</Button>
							}
						>
							{price(139)} a month from {resets}, instead of {price(79)}. Nothing to pay today.
						</Way>
						<Way
							title="Not now"
							action={
								<Button
									size="sm"
									variant="outline"
									onClick={() => setDone('Kept as a draft. Nobody new was turned away.')}
								>
									Keep the draft
								</Button>
							}
						>
							People can still follow you. We told you 14 days ago, and sending waits until you
							decide.
						</Way>
					</div>
				</PublishStop>
			</>
		);
	}

	return (
		<>
			<Controls value={view} onChange={show} views={views} />
			<PlanPage member={member}>
				{view === 'growing' ? (
					<output className="flex gap-3 rounded-lg border p-4 text-sm">
						<TrendingUpIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<span className="grid gap-0.5">
							<span className="font-medium">You passed 25,000 followers</span>
							<span className="text-muted-foreground">
								October stays {price(45)}. From {resets} it’s {price(79)} a month, or {price(45)}{' '}
								again if you’re back under 25,000 by then.
							</span>
						</span>
					</output>
				) : null}
				<section aria-labelledby="now" className="grid gap-6 @3xl/main:grid-cols-2">
					<div className="grid content-start gap-1">
						<h2 id="now" className="text-sm text-muted-foreground">
							You have
						</h2>
						<p className="text-4xl font-semibold tracking-tight tabular-nums">
							{formatCount(followers)}
						</p>
						<p>followers</p>
						{member ? null : (
							<p className="mt-3 text-sm">
								<span className="font-medium">
									{price(view === 'growing' ? 45 : size.monthly)} for October.
								</span>{' '}
								<span className="text-muted-foreground">
									{view === 'growing'
										? 'The price is set by your followers on the 1st.'
										: `The same until you pass ${formatCount(size.upTo)}.`}
								</span>
							</p>
						)}
					</div>
					<div className="grid gap-6 rounded-lg border p-4">
						<Meter label={kindInfo.sends.label} count={used.sends} limit={everyone.sends}>
							{kindInfo.sends.what}
						</Meter>
						<Meter label={kindInfo.seats.label} count={used.seats} limit={everyone.seats}>
							{kindInfo.seats.what}
						</Meter>
						<p className="text-xs text-muted-foreground">
							Every brand gets {everyone.sends} sends and {everyone.seats} seats, whatever it pays.
						</p>
					</div>
				</section>
				{member ? null : (
					<>
						<section aria-labelledby="most" className="grid gap-5 rounded-lg border p-4">
							<div className="grid gap-1">
								<h2 id="most" className="font-semibold">
									The most you’ll pay
								</h2>
								<p className="text-sm text-muted-foreground">
									Your price rises by itself up to here and never past it.
								</p>
							</div>
							<output
								htmlFor="most-size"
								className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-2xl font-semibold tabular-nums"
							>
								<span>{formatCount(sizes[most].upTo)} followers</span>
								<span>
									{price(sizes[most].monthly)}{' '}
									<span className="text-sm font-normal text-muted-foreground">a month</span>
								</span>
							</output>
							<div className="grid gap-2">
								<input
									id="most-size"
									type="range"
									aria-labelledby="most"
									aria-valuetext={`${formatCount(sizes[most].upTo)} followers, ${price(sizes[most].monthly)} a month`}
									min={0}
									max={sizes.length - 1}
									step={1}
									value={most}
									onChange={(event) => setMost(Math.max(at, Number(event.target.value)))}
									className="h-6 w-full cursor-pointer rounded-sm accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
								<p className="text-sm text-muted-foreground">
									You’re in the {formatCount(size.upTo)} size now, so it can’t go lower than that.
								</p>
							</div>
							<div className="flex flex-wrap items-center gap-3">
								<Button size="sm" disabled={most === saved} onClick={() => setSaved(most)}>
									Save
								</Button>
								<output className="text-sm text-muted-foreground">
									{most === saved
										? `Set to ${price(sizes[saved].monthly)} a month.`
										: `Was ${price(sizes[saved].monthly)} a month.`}
								</output>
							</div>
						</section>
						<section aria-labelledby="sizes" className="grid gap-3">
							<h2 id="sizes" className="font-semibold">
								What each size costs
							</h2>
							<ul className="divide-y rounded-lg border text-sm">
								{sizes.map((s, index) => (
									<li
										key={s.upTo}
										aria-current={index === at}
										className={cn(
											'flex justify-between gap-4 px-4 py-2.5 tabular-nums',
											index === at && 'bg-accent/50 font-medium',
											index > saved && 'text-muted-foreground'
										)}
									>
										<span>
											Up to {formatCount(s.upTo)}
											{index === at ? <span className="ms-2 font-normal">You’re here</span> : null}
											{index === saved && index !== at ? (
												<span className="ms-2 font-normal text-muted-foreground">Your most</span>
											) : null}
										</span>
										<span>{s.monthly === 0 ? 'Free' : price(s.monthly)}</span>
									</li>
								))}
							</ul>
						</section>
						<Payment>
							{price(size.monthly)} on {resets}, if you still have{' '}
							{formatCount(sizes[at - 1]?.upTo ?? 0)} to {formatCount(size.upTo)} followers.
						</Payment>
					</>
				)}
			</PlanPage>
		</>
	);
}

'use client';

// 19 Analytics · Option 3: Audience over time
//
// An Insights page in the studio leads with the audience: followers, how many came and went each
// week, and the usual rates across recent sends. Recent promotions sit below as one line each.
//
// Mobbin references (researched through the Mobbin MCP):
// - Klaviyo — https://mobbin.com/screens/3164af62-f2f2-4f32-a3f3-6d59331ce6ba
//   Taken: followers as a line beside new and lost as bars, each with its total above.
// - Kit — https://mobbin.com/screens/35b96220-1685-4827-a7d1-64bc1419bba1
//   Taken: lifetime totals and the last 90 days' averages in one strip under the chart.
// - Substack — https://mobbin.com/screens/4bf687f1-37ea-4584-98fb-8fca277b37a1
//   Taken: a home that opens on the audience, with the latest post beside it.
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { PrivacyNote } from './parts/privacy-note';
import { count, followerWeeks, rate, sent, shown } from './parts/stats';

function FollowersChart({ weeks }: { weeks: typeof followerWeeks }) {
	const width = 560;
	const height = 160;
	const values = weeks.map((w) => w.followers);
	const min = Math.min(...values) * 0.99;
	const max = Math.max(...values) * 1.005;
	const x = (i: number) => (i / (weeks.length - 1)) * width;
	const y = (v: number) => height - ((v - min) / (max - min)) * height;
	const line = weeks
		.map((w, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(w.followers).toFixed(1)}`)
		.join(' ');
	return (
		<figure className="grid gap-2">
			<svg
				viewBox={`0 0 ${width} ${height}`}
				className="h-40 w-full overflow-visible text-primary"
				aria-hidden
			>
				<path d={`${line} L${width},${height} L0,${height} Z`} className="fill-primary/10" />
				<path
					d={line}
					className="fill-none stroke-current"
					strokeWidth={2}
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
			<figcaption className="flex justify-between text-xs text-muted-foreground">
				<span className="sr-only">
					Followers went from {count(values[0])} in the week of {weeks[0].week} to{' '}
					{count(values.at(-1)!)} in the week of {weeks.at(-1)!.week}.
				</span>
				<span>{weeks[0].week}</span>
				<span>{weeks.at(-1)!.week}</span>
			</figcaption>
		</figure>
	);
}

function GainedLost({ weeks }: { weeks: typeof followerWeeks }) {
	const peak = Math.max(...weeks.map((w) => w.gained));
	return (
		<ul className="flex h-40 items-end gap-2" aria-label="New and lost followers each week">
			{weeks.map((w) => (
				<li key={w.week} className="flex h-full flex-1 flex-col justify-end gap-0.5">
					<span className="sr-only">
						Week of {w.week}: {count(w.gained)} new, {count(w.lost)} lost
					</span>
					<span
						aria-hidden
						className="rounded-sm bg-emerald-600/70"
						style={{ height: `${(w.gained / peak) * 80}%` }}
					/>
					<span
						aria-hidden
						className="rounded-sm bg-destructive/60"
						style={{ height: `${(w.lost / peak) * 80}%` }}
					/>
				</li>
			))}
		</ul>
	);
}

export default function AudienceOverTime() {
	const [range, setRange] = useState<'month' | 'quarter'>('quarter');
	const weeks = range === 'month' ? followerWeeks.slice(-5) : followerWeeks;
	const latest = weeks.at(-1)!;
	const gained = weeks.reduce((n, w) => n + w.gained, 0);
	const lost = weeks.reduce((n, w) => n + w.lost, 0);
	const recent = sent.filter((s) => shown(s.delivered));
	const opened = rate(
		recent.reduce((n, s) => n + s.opened, 0),
		recent.reduce((n, s) => n + s.delivered, 0)
	);
	const favorited = rate(
		recent.reduce((n, s) => n + s.favorited, 0),
		recent.reduce((n, s) => n + s.delivered, 0)
	);
	return (
		<StudioShell title="Insights">
			<div className="mx-auto grid max-w-5xl gap-6 p-4 md:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h1 className="text-xl font-semibold">Your audience</h1>
					<ToggleGroup
						variant="outline"
						size="sm"
						value={[range]}
						onValueChange={(value) => value[0] && setRange(value[0] as 'month' | 'quarter')}
						aria-label="Period"
					>
						<ToggleGroupItem value="month">Last month</ToggleGroupItem>
						<ToggleGroupItem value="quarter">Last 3 months</ToggleGroupItem>
					</ToggleGroup>
				</div>
				<div className="grid gap-3 lg:grid-cols-2">
					<section className="grid gap-3 rounded-lg border p-4">
						<div>
							<h2 className="text-sm text-muted-foreground">Followers</h2>
							<p className="text-2xl font-semibold tabular-nums">{count(latest.followers)}</p>
						</div>
						<FollowersChart weeks={weeks} />
					</section>
					<section className="grid gap-3 rounded-lg border p-4">
						<div className="flex gap-6">
							<div>
								<h2 className="text-sm text-muted-foreground">New</h2>
								<p className="text-2xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
									+{count(gained)}
								</p>
							</div>
							<div>
								<h2 className="text-sm text-muted-foreground">Unfollowed</h2>
								<p className="text-2xl font-semibold text-destructive tabular-nums">
									−{count(lost)}
								</p>
							</div>
						</div>
						<GainedLost weeks={weeks} />
					</section>
				</div>
				<dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 sm:grid-cols-3">
					<div>
						<dt className="text-xs text-muted-foreground">Usually opened</dt>
						<dd className="text-xl font-semibold tabular-nums">{opened}</dd>
					</div>
					<div>
						<dt className="text-xs text-muted-foreground">Usually favorited</dt>
						<dd className="text-xl font-semibold tabular-nums">{favorited}</dd>
					</div>
					<div>
						<dt className="text-xs text-muted-foreground">Promotions sent</dt>
						<dd className="text-xl font-semibold tabular-nums">{sent.length}</dd>
					</div>
				</dl>
				<section aria-labelledby="recent" className="grid gap-2">
					<h2 id="recent" className="text-sm font-medium">
						Recent promotions
					</h2>
					<ul className="divide-y rounded-lg border text-sm">
						{sent.map((s) => (
							<li key={s.id} className="flex items-center gap-3 p-3">
								<span className="min-w-0 flex-1">
									<span className="block truncate font-medium">{s.title}</span>
									<span className="text-xs text-muted-foreground">Sent {s.sentOn}</span>
								</span>
								<span className="text-end text-xs text-muted-foreground">
									{shown(s.delivered) ? (
										<>
											<span className="block text-sm text-foreground tabular-nums">
												{rate(s.opened, s.delivered)} opened
											</span>
											{rate(s.favorited, s.delivered)} favorited
										</>
									) : (
										'Too few to show'
									)}
								</span>
							</li>
						))}
					</ul>
				</section>
				<PrivacyNote />
			</div>
		</StudioShell>
	);
}

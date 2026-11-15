'use client';

// 19 Analytics · Option 2: A report per promotion
//
// Each sent promotion has its own report, opened from Report in its menu: four numbers across the
// top, then the funnel from delivered to favorited with how many dropped off at each step, and
// what happened after (unfollows), each beside the publisher's usual.
//
// Mobbin references (researched through the Mobbin MCP):
// - Outseta — https://mobbin.com/screens/7a71aa0b-3ec9-4a09-ad81-bca70ab64b18
//   Taken: one report per send, with delivered and opened as numbers over thin bars.
// - Mailchimp — https://mobbin.com/screens/ddfbd5d9-4aec-4614-afdc-94c82bde4fae
//   Taken: the funnel's steps in a row, with the drop-off between each.
// - Juicebox — https://mobbin.com/screens/774a41e7-26b8-43b9-9d05-41db01134411
//   Taken: stat cards across the top, each with how it compares.
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { SmallSend } from './parts/funnel';
import { PrivacyNote } from './parts/privacy-note';
import { count, rate, sent, shown, steps } from './parts/stats';

/** The publisher's usual rates, over its last three sends. */
const usual = (key: 'opened' | 'expanded' | 'favorited' | 'unfollowed') => {
	const recent = sent.filter((s) => shown(s.delivered)).slice(0, 3);
	const part = recent.reduce((n, s) => n + s[key], 0);
	const of = recent.reduce((n, s) => n + s.delivered, 0);
	return rate(part, of);
};

export default function ReportPerPromotion() {
	const [id, setId] = useState(sent[0].id);
	const stats = sent.find((s) => s.id === id)!;
	const funnel = steps(stats);
	return (
		<StudioShell title="Report">
			<div className="mx-auto grid max-w-4xl gap-6 p-4 md:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Button variant="ghost" size="sm">
						<ArrowLeftIcon className="rtl:rotate-180" />
						Promotions
					</Button>
					<Select
						items={sent.map((s) => ({ label: s.title, value: s.id }))}
						value={id}
						onValueChange={(value) => value && setId(value)}
					>
						<SelectTrigger className="w-72 max-w-full" aria-label="Promotion">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{sent.map((s) => (
								<SelectItem key={s.id} value={s.id}>
									{s.title}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div>
					<h1 className="text-xl font-semibold">{stats.title}</h1>
					<p className="text-sm text-muted-foreground">Sent {stats.sentOn} · totals since then</p>
				</div>
				{shown(stats.delivered) ? (
					<>
						<dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
							{[
								{
									label: 'Delivered',
									value: count(stats.delivered),
									note: 'to followers’ inboxes'
								},
								{
									label: 'Opened',
									value: rate(stats.opened, stats.delivered),
									note: `Usually ${usual('opened')}`
								},
								{
									label: 'Opened full screen',
									value: rate(stats.expanded, stats.delivered),
									note: `Usually ${usual('expanded')}`
								},
								{
									label: 'Favorited',
									value: rate(stats.favorited, stats.delivered),
									note: `Usually ${usual('favorited')}`
								}
							].map((stat) => (
								<div key={stat.label} className="rounded-lg border p-4">
									<dt className="text-xs text-muted-foreground">{stat.label}</dt>
									<dd className="mt-1 text-2xl font-semibold tabular-nums">{stat.value}</dd>
									<dd className="text-xs text-muted-foreground">{stat.note}</dd>
								</div>
							))}
						</dl>
						<section aria-labelledby="funnel" className="grid gap-3 rounded-lg border p-4">
							<h2 id="funnel" className="text-sm font-medium">
								From delivered to favorited
							</h2>
							<ol className="grid items-end gap-2 sm:grid-cols-[repeat(4,1fr)]">
								{funnel.map((step, index) => (
									<li key={step.label} className="grid gap-2">
										<div className="flex h-40 items-end rounded-md bg-muted">
											<div
												className="w-full rounded-md bg-primary"
												style={{ height: `${(step.value / stats.delivered) * 100}%` }}
											/>
										</div>
										<div className="text-sm">
											<p className="font-medium">{step.label}</p>
											<p className="tabular-nums">{count(step.value)}</p>
											{index > 0 ? (
												<p className="flex items-center gap-1 text-xs text-muted-foreground">
													<ArrowRightIcon className="size-3 rtl:rotate-180" />
													{rate(funnel[index - 1].value - step.value, funnel[index - 1].value)}{' '}
													dropped off
												</p>
											) : null}
										</div>
									</li>
								))}
							</ol>
						</section>
						<section aria-labelledby="after" className="grid gap-1 rounded-lg border p-4 text-sm">
							<h2 id="after" className="font-medium">
								After it arrived
							</h2>
							<p>
								<span className="font-semibold tabular-nums">{count(stats.unfollowed)}</span>{' '}
								unfollowed within a week ({rate(stats.unfollowed, stats.delivered)}; usually{' '}
								{usual('unfollowed')}).
							</p>
						</section>
					</>
				) : (
					<SmallSend />
				)}
				<PrivacyNote />
			</div>
		</StudioShell>
	);
}

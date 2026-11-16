'use client';

// A promotion's report (issue 67), from the chosen design (19, option 2, "A report per
// promotion"): delivered, opened, opened full screen and favorited across the top, each beside
// the publisher's usual; the funnel with its drop-off; and the unfollows after. Totals only: the
// server sends no count from fewer than 10 people, and nothing that names a follower.
import { useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import type { FunctionReturnType } from 'convex/server';
import { ArrowLeftIcon, ArrowRightIcon, ShieldCheckIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { minimumCohort } from '@/convex/lib/analytics';
import { useStudioPublisher } from '../lists/use-studio-publisher';

type Report = FunctionReturnType<typeof api.analytics.report>;
type Totals = Report['totals'];

const formatDay = (time: number) =>
	new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const countText = (n: number | null) =>
	n === null ? `Fewer than ${minimumCohort}` : n.toLocaleString('en-US');

/** A percentage, whole above 1% and to one place below; a dash when either count is hidden. */
function rate(part: number | null, of: number | null) {
	if (part === null || of === null || of === 0) return '—';
	const percent = (part / of) * 100;
	return percent < 1 ? `${percent.toFixed(1)}%` : `${Math.round(percent)}%`;
}

export function PromotionReport() {
	const { promotionId } = useParams<{ promotionId: string }>();
	return (
		<NotFoundBoundary>
			<ReportFor promotionId={promotionId as Id<'promotions'>} />
		</NotFoundBoundary>
	);
}

/** A promotion that isn't the caller's, or hasn't gone out, reads as not found. */
class NotFoundBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
	state = { failed: false };
	static getDerivedStateFromError(error: unknown) {
		if (error instanceof ConvexError) return { failed: true };
		throw error;
	}
	render() {
		if (!this.state.failed) return this.props.children;
		return (
			<div className="mx-auto grid max-w-4xl gap-3 p-4 md:p-6">
				<p className="text-sm text-muted-foreground">
					There’s no report for this promotion: it hasn’t gone out to followers, or it isn’t yours.
				</p>
				<Button
					variant="outline"
					size="sm"
					className="justify-self-start"
					render={<Link href="/studio/promotions" />}
				>
					<ArrowLeftIcon className="rtl:rotate-180" />
					Promotions
				</Button>
			</div>
		);
	}
}

function Loading() {
	return (
		<div className="mx-auto grid max-w-4xl gap-4 p-4 md:p-6" aria-busy="true">
			<output className="sr-only">Loading the report…</output>
			<Skeleton className="h-7 w-80" />
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{Array.from({ length: 4 }, (_, i) => (
					<Skeleton key={i} className="h-24" />
				))}
			</div>
			<Skeleton className="h-56" />
		</div>
	);
}

function ReportFor({ promotionId }: { promotionId: Id<'promotions'> }) {
	const report = useQuery(api.analytics.report, { promotionId });
	const publisher = useStudioPublisher();
	const sent = useQuery(api.analytics.sent, publisher ? { publisherId: publisher._id } : 'skip');
	const router = useRouter();
	if (report === undefined) return <Loading />;
	const { totals, usual } = report;
	const small = totals.delivered === null;
	const steps: { label: string; key: keyof Totals }[] = [
		{ label: 'Delivered', key: 'delivered' },
		{ label: 'Opened', key: 'opened' },
		{ label: 'Opened full screen', key: 'expanded' },
		{ label: 'Favorited', key: 'favorited' }
	];
	const usually = (key: keyof Totals) =>
		usual ? `Usually ${rate(usual[key], usual.delivered)}` : 'Nothing to compare yet';

	return (
		<div className="mx-auto grid max-w-4xl gap-6 p-4 md:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Button variant="ghost" size="sm" render={<Link href="/studio/promotions" />}>
					<ArrowLeftIcon className="rtl:rotate-180" />
					Promotions
				</Button>
				{sent && sent.length > 1 ? (
					<Select
						items={sent.map((s) => ({ label: s.title, value: s.promotionId }))}
						value={promotionId}
						onValueChange={(value) => value && router.push(`/studio/report/${value}`)}
					>
						<SelectTrigger className="w-72 max-w-full" aria-label="Promotion">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{sent.map((s) => (
								<SelectItem key={s.promotionId} value={s.promotionId}>
									{s.title}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : null}
			</div>
			<div>
				<h1 className="text-xl font-semibold">{report.title}</h1>
				<p className="text-sm text-muted-foreground">
					Sent {formatDay(report.sentAt)} · totals since then
				</p>
				{report.countingSince ? (
					<p className="mt-1 text-sm text-muted-foreground">
						It went out before opens, favorites and unfollows were counted, so those start on{' '}
						{formatDay(report.countingSince)}.
					</p>
				) : null}
			</div>
			{small ? (
				<p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
					Sent to fewer than {minimumCohort} people, so its numbers aren’t shown: with so few, they
					could point to someone.
				</p>
			) : (
				<>
					<dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<div className="rounded-lg border p-4">
							<dt className="text-xs text-muted-foreground">Delivered</dt>
							<dd className="mt-1 text-2xl font-semibold tabular-nums">
								{countText(totals.delivered)}
							</dd>
							<dd className="text-xs text-muted-foreground">to followers’ inboxes</dd>
						</div>
						{steps.slice(1).map((step) => (
							<div key={step.key} className="rounded-lg border p-4">
								<dt className="text-xs text-muted-foreground">{step.label}</dt>
								<dd className="mt-1 text-2xl font-semibold tabular-nums">
									{rate(totals[step.key], totals.delivered)}
								</dd>
								<dd className="text-xs text-muted-foreground">{usually(step.key)}</dd>
							</div>
						))}
					</dl>
					<section aria-labelledby="funnel" className="grid gap-3 rounded-lg border p-4">
						<h2 id="funnel" className="text-sm font-medium">
							From delivered to favorited
						</h2>
						<ol className="grid items-end gap-4 sm:grid-cols-4">
							{steps.map((step, index) => {
								const value = totals[step.key];
								const previous = index > 0 ? totals[steps[index - 1].key] : null;
								const height =
									value === null || totals.delivered === null
										? 0
										: (value / totals.delivered) * 100;
								return (
									<li key={step.key} className="grid gap-2">
										<div aria-hidden className="flex h-40 items-end rounded-md bg-muted">
											<div
												className="w-full rounded-md bg-primary"
												style={{ height: `${height}%` }}
											/>
										</div>
										<div className="text-sm">
											<p className="font-medium">{step.label}</p>
											<p className="tabular-nums">{countText(value)}</p>
											{index > 0 ? (
												<p className="flex items-center gap-1 text-xs text-muted-foreground">
													<ArrowRightIcon className="size-3 rtl:rotate-180" />
													{value !== null && previous !== null
														? `${rate(previous - value, previous)} dropped off`
														: 'Drop-off hidden'}
												</p>
											) : null}
										</div>
									</li>
								);
							})}
						</ol>
					</section>
					<section aria-labelledby="after" className="grid gap-1 rounded-lg border p-4 text-sm">
						<h2 id="after" className="font-medium">
							After it arrived
						</h2>
						<p>
							<span className="font-semibold tabular-nums">{countText(totals.unfollowed)}</span>{' '}
							unfollowed within a week ({rate(totals.unfollowed, totals.delivered)}
							{usual ? `; usually ${rate(usual.unfollowed, usual.delivered)}` : ''}).
						</p>
					</section>
				</>
			)}
			<p className="flex gap-2 text-xs text-muted-foreground">
				<ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0" />
				<span>
					Totals only. You never see who opened, favorited or unfollowed, and any number from fewer
					than {minimumCohort} people is hidden.
				</span>
			</p>
		</div>
	);
}

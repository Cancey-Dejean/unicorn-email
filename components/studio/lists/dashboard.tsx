'use client';

// The studio dashboard from the chosen design (06, option 3's): followers and
// promotions by month, then promotions grouped by how soon each needs the designer. Needs you and Going out fill in with
// publishing (Phase 5); published promotions are only in Promotions.
import { useQuery } from 'convex/react';
import { FilePenIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { StateMessage } from '@/components/inbox/states';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';
import type { StudioPromotion } from '@/lib/studio';
import { PromotionActions } from './promotion-actions';
import { StatusBadge } from './status-badge';
import { TemplateThumb } from './template-thumb';
import { GetFollowers } from './get-followers';
import { useStudioPublisher } from './use-studio-publisher';

function ChartsSkeleton() {
	return (
		<div className="mb-6 grid gap-4 md:grid-cols-2">
			<Skeleton className="h-95 rounded-xl" />
			<Skeleton className="h-95 rounded-xl" />
		</div>
	);
}

// The charts' library is only needed here, so it loads with them.
const DashboardCharts = dynamic(() => import('./dashboard-charts').then((m) => m.DashboardCharts), {
	ssr: false,
	loading: ChartsSkeleton
});

type Section = { title: string; hint: string; rows: StudioPromotion[] };

function Row({ promotion }: { promotion: StudioPromotion }) {
	return (
		<li className="flex items-center gap-3 p-3 text-sm">
			{promotion.preview ? (
				<TemplateThumb
					source={promotion.preview}
					name={promotion.title}
					className="w-20 shrink-0 max-sm:hidden"
				/>
			) : null}
			<div className="min-w-0 flex-1">
				<p className="flex flex-wrap items-center gap-2">
					<span className="truncate font-medium">{promotion.title}</span>
					<StatusBadge status={promotion.status} testing={promotion.testing} />
				</p>
				<p className="mt-0.5 truncate text-muted-foreground">
					Saved {formatReceived(promotion.updatedAt)}
				</p>
			</div>
			<PromotionActions promotion={promotion} />
		</li>
	);
}

function Sections({ sections }: { sections: Section[] }) {
	return sections
		.filter((section) => section.rows.length)
		.map((section) => (
			<section key={section.title} className="mt-6 first:mt-0">
				<h2 className="font-medium">
					{section.title} <span className="text-muted-foreground">{section.rows.length}</span>
				</h2>
				<p className="text-sm text-muted-foreground">{section.hint}</p>
				<ul className="mt-2 divide-y rounded-lg border">
					{section.rows.map((promotion) => (
						<Row key={promotion._id} promotion={promotion} />
					))}
				</ul>
			</section>
		));
}

export function StudioDashboard() {
	const publisher = useStudioPublisher();
	const args = publisher ? { publisherId: publisher._id } : 'skip';
	const summary = useQuery(api.studio.summary, args);
	const promotions = useQuery(api.studio.promotions, args);

	if (!summary || !promotions) {
		return (
			<div className="mx-auto max-w-4xl space-y-4 p-4 lg:p-8" aria-busy="true">
				<ChartsSkeleton />
				<Skeleton className="h-5 w-48" />
				<Skeleton className="h-24" />
			</div>
		);
	}

	const drafts = promotions.filter((p) => p.status === 'draft');
	const published = promotions.filter((p) => p.status !== 'draft' && p.status !== 'removed').length;
	return (
		<div className="mx-auto max-w-4xl p-4 lg:p-8">
			<DashboardCharts
				followers={summary.followers}
				followersByMonth={summary.followersByMonth}
				publishedByMonth={summary.publishedByMonth}
			/>
			{publisher?.status === 'approved' ? (
				<GetFollowers name={publisher.name} slug={publisher.slug} />
			) : null}
			{drafts.length ? (
				<Sections
					sections={[{ title: 'Pick up where you left off', hint: 'Your drafts.', rows: drafts }]}
				/>
			) : (
				<StateMessage
					className="h-auto rounded-lg border py-10"
					words={{
						icon: FilePenIcon,
						title: 'No drafts in progress',
						description: 'Start a promotion with New promotion, from one of your templates.'
					}}
				/>
			)}
			<p className="mt-6 text-sm">
				<Link href="/studio/promotions" className="underline-offset-4 hover:underline">
					See all {promotions.length} promotions, including {published} published
				</Link>
			</p>
		</div>
	);
}

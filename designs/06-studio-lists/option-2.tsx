'use client';

// 06 Studio lists · Option 2: Pipeline board and template gallery
//
// Mobbin references (researched through the Mobbin MCP):
// - Strut — https://mobbin.com/screens/7696b0fd-e7eb-490d-9027-85ea7b6d522f
//   Taken: one column per stage with a count in its header and plain cards underneath.
// - Buffer — https://mobbin.com/screens/ce57e680-83b0-4808-9a98-10bf5fc89490
//   Taken: cards led by a preview of the content, with the title and a tag below.
// - HoneyBook — https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a
//   Taken: templates as a thumbnail grid with the name and a "…" menu under each.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	formatCount,
	publicationStatuses,
	studioPromotions,
	studioPublisher,
	type PublicationStatus,
	type StudioPromotion
} from '@/designs/mock/studio';
import { PromotionActions, primaryAction } from './parts/promotion-actions';
import { StatusBadge, statusInfo } from './parts/status-badge';
import { StudioShell } from './parts/studio-shell';
import { StudioActions, type StudioSurface } from './parts/studio-tabs';
import { TemplateGallery } from './parts/template-gallery';
import { TemplateThumb } from './parts/template-thumb';

const inStatus = (status: PublicationStatus) => studioPromotions.filter((p) => p.status === status);
const attention = studioPromotions.filter((p) => p.status === 'failed' || p.status === 'paused');

function BoardCard({ promotion }: { promotion: StudioPromotion }) {
	const progress =
		promotion.delivered !== null && promotion.audience
			? (promotion.delivered / promotion.audience) * 100
			: null;
	return (
		<article className="rounded-lg border bg-background p-3 shadow-xs">
			<TemplateThumb template={promotion.template} className="aspect-2/1" />
			<div className="mt-2 flex items-start gap-1">
				<h3 className="min-w-0 flex-1 text-sm leading-snug font-medium">{promotion.title}</h3>
				<PromotionActions promotion={promotion} />
			</div>
			<p className="mt-1 text-xs text-muted-foreground">{promotion.note ?? promotion.when}</p>
			{progress !== null ? (
				<>
					<progress
						className="mt-2 block h-1 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
						aria-label="Delivered"
						value={Math.round(progress)}
						max={100}
					/>
					<p className="mt-1 text-xs text-muted-foreground tabular-nums">
						{formatCount(promotion.delivered)} of {formatCount(promotion.audience)} delivered
					</p>
				</>
			) : null}
		</article>
	);
}

export default function PipelineBoard() {
	const [surface, setSurface] = useState<StudioSurface>('Dashboard');
	// The dashboard shows only the stages still moving; Promotions shows every status.
	const columns: readonly PublicationStatus[] =
		surface === 'Dashboard' ? ['draft', 'scheduled', 'publishing'] : publicationStatuses;

	return (
		<StudioShell title={surface} actions={<StudioActions value={surface} onChange={setSurface} />}>
			{surface === 'Templates' ? (
				<TemplateGallery />
			) : (
				<div className="flex h-full flex-col">
					{surface === 'Dashboard' ? (
						<div className="grid gap-3 border-b p-4 md:grid-cols-3 lg:px-6">
							<div>
								<p className="text-sm text-muted-foreground">{studioPublisher.name}</p>
								<p className="text-2xl font-semibold tabular-nums">
									{formatCount(studioPublisher.followers)}{' '}
									<span className="text-sm font-normal text-muted-foreground">followers</span>
								</p>
							</div>
							{attention.map((promotion) => (
								<div
									key={promotion.id}
									className="flex items-center gap-3 rounded-lg border p-3 text-sm"
								>
									<div className="min-w-0 flex-1">
										<StatusBadge status={promotion.status} />
										<p className="mt-1 truncate font-medium">{promotion.title}</p>
										<p className="truncate text-xs text-muted-foreground">{promotion.note}</p>
									</div>
									<Button variant="outline" size="sm">
										{primaryAction[promotion.status]}
									</Button>
								</div>
							))}
						</div>
					) : null}
					{/* One column per status; the board scrolls sideways when they do not all fit. */}
					<div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4 lg:px-6">
						{columns.map((status) => (
							<section
								key={status}
								className="flex w-72 shrink-0 flex-col rounded-xl bg-muted/60 p-2"
							>
								<h2 className="flex items-center gap-2 px-1 pb-2 text-sm font-medium">
									<StatusBadge status={status} className="bg-background" />
									<span className="text-muted-foreground">{inStatus(status).length}</span>
									<span className="sr-only">{statusInfo[status].label} promotions</span>
								</h2>
								<div className="flex flex-col gap-2">
									{inStatus(status).length === 0 ? (
										<p className="p-4 text-center text-xs text-muted-foreground">Nothing here</p>
									) : null}
									{inStatus(status).map((promotion) => (
										<BoardCard key={promotion.id} promotion={promotion} />
									))}
								</div>
							</section>
						))}
					</div>
				</div>
			)}
		</StudioShell>
	);
}

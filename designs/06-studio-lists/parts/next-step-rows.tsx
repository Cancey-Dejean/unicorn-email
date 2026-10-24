'use client';

// Promotions grouped into sections, each row saying what happened and what to do next, in words
// and as a button (options 3 and chosen).
import { Button } from '@/components/ui/button';
import { formatCount, type StudioPromotion } from '@/designs/mock/studio';
import { PromotionActions, primaryAction } from './promotion-actions';
import { StatusBadge } from './status-badge';
import { TemplateThumb } from './template-thumb';

export type RowSection = { title: string; hint?: string; rows: StudioPromotion[] };

function Row({ promotion }: { promotion: StudioPromotion }) {
	const urgent = promotion.status === 'failed' || promotion.status === 'paused';
	return (
		<li className="flex items-center gap-3 p-3 text-sm">
			<TemplateThumb template={promotion.template} className="w-20 shrink-0 max-sm:hidden" />
			<div className="min-w-0 flex-1">
				<p className="flex flex-wrap items-center gap-2">
					<span className="truncate font-medium">{promotion.title}</span>
					<StatusBadge status={promotion.status} />
				</p>
				<p className="mt-0.5 truncate text-muted-foreground">
					{promotion.note ?? promotion.when}
					{promotion.delivered !== null
						? ` · ${formatCount(promotion.delivered)} of ${formatCount(promotion.audience)} delivered`
						: null}
				</p>
			</div>
			<Button variant={urgent ? 'default' : 'outline'} size="sm">
				{primaryAction[promotion.status]}
			</Button>
			<PromotionActions promotion={promotion} />
		</li>
	);
}

export function NextStepSections({ sections }: { sections: RowSection[] }) {
	return sections
		.filter((section) => section.rows.length)
		.map((section) => (
			<section key={section.title} className="mt-6 first:mt-0">
				<h2 className="font-medium">
					{section.title} <span className="text-muted-foreground">{section.rows.length}</span>
				</h2>
				{section.hint ? <p className="text-sm text-muted-foreground">{section.hint}</p> : null}
				<ul className="mt-2 divide-y rounded-lg border">
					{section.rows.map((promotion) => (
						<Row key={promotion.id} promotion={promotion} />
					))}
				</ul>
			</section>
		));
}

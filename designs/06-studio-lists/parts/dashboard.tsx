// Option 3's dashboard, which the chosen design keeps: the follower strip, then promotions grouped
// by how soon each one needs the designer.
import {
	formatCount,
	studioPromotions,
	studioPublisher,
	type PublicationStatus
} from '@/designs/mock/studio';
import type { RowSection } from './next-step-rows';

const inStatus = (...statuses: PublicationStatus[]) =>
	studioPromotions.filter((p) => statuses.includes(p.status));

export const dashboardSections: RowSection[] = [
	{
		title: 'Needs you',
		hint: 'Stopped before reaching everyone.',
		rows: inStatus('failed', 'paused')
	},
	{
		title: 'Going out',
		hint: 'In progress or on the calendar.',
		rows: inStatus('publishing', 'scheduled')
	},
	{ title: 'Pick up where you left off', hint: 'Your drafts.', rows: inStatus('draft') }
];

export function FollowerStrip() {
	return (
		<p className="mb-6 rounded-lg bg-muted px-4 py-3 text-sm">
			<span className="font-medium">{studioPublisher.name}</span> has{' '}
			<span className="font-medium tabular-nums">{formatCount(studioPublisher.followers)}</span>{' '}
			followers. 6 promotions published this month.
		</p>
	);
}

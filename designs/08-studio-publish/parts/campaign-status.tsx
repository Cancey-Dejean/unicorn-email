// What happened after publishing, for each status, with the one action that matters.
import { Button } from '@/components/ui/button';
import { primaryAction } from '@/designs/06-studio-lists/parts/promotion-actions';
import { StatusBadge } from '@/designs/06-studio-lists/parts/status-badge';
import { formatCount } from '@/designs/mock/studio';
import type { PublishFlow } from './publish-flow';

function copyFor(flow: PublishFlow) {
	return {
		scheduled: {
			title: `Scheduled for ${flow.whenLabel}`,
			text: 'Nothing has gone out yet. You can change or cancel it until it starts.',
			secondary: 'Cancel schedule'
		},
		publishing: {
			title: `Publishing to ${flow.audienceLabel} followers`,
			text: 'You can leave this page. Publishing carries on without you.',
			secondary: ''
		},
		published: {
			title: `Published to ${flow.audienceLabel} followers`,
			text: 'Finished today at 10:31 AM. It is now in their inboxes.',
			secondary: 'Back to promotions'
		},
		paused: {
			title: 'Paused',
			text: 'Followers who already have it keep it. Resume to deliver to the rest, or leave it here.',
			secondary: 'Stop for good'
		},
		failed: {
			title: 'Publishing failed',
			text: 'Nothing was delivered. An image went missing after the template changed. Fix it and try again.',
			secondary: 'Back to promotions'
		}
	}[flow.status ?? 'scheduled'];
}

export function CampaignStatus({
	flow,
	compact = false
}: {
	flow: PublishFlow;
	compact?: boolean;
}) {
	if (!flow.status) return null;
	const copy = copyFor(flow);
	const percent =
		flow.delivered === null ? null : Math.round((flow.delivered / flow.audience) * 100);

	const body = (
		<>
			<StatusBadge status={flow.status} />
			<h2 className={compact ? 'mt-2 font-semibold' : 'mt-3 text-xl font-semibold'}>
				{copy.title}
			</h2>
			{percent !== null && flow.status !== 'failed' ? (
				<>
					<progress
						className="mt-3 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
						aria-label="Delivered"
						value={percent}
						max={100}
					/>
					<p className="mt-1.5 text-sm tabular-nums">
						{formatCount(flow.delivered)} of {flow.audienceLabel} delivered
					</p>
				</>
			) : null}
			<p className="mt-2 text-sm text-muted-foreground">{copy.text}</p>
			<div className="mt-4 flex flex-wrap gap-2">
				<Button variant={flow.status === 'published' ? 'outline' : 'default'}>
					{primaryAction[flow.status]}
				</Button>
				{copy.secondary ? <Button variant="ghost">{copy.secondary}</Button> : null}
			</div>
		</>
	);

	// A failure is announced at once; any other status politely.
	return flow.status === 'failed' ? (
		<div role="alert">{body}</div>
	) : (
		<output className="block">{body}</output>
	);
}

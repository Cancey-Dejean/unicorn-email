'use client';

// 08 Studio publish · Option 3: Stay in the editor
//
// Continues the Publish panel chosen for the editor (07), so publishing never leaves the screen.
//
// Mobbin references (researched through the Mobbin MCP):
// - Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
//   Taken: everything about publishing lives in the small panel under the Publish button.
// - Wix — https://mobbin.com/screens/b778c7a8-0471-432c-b25e-8cdf0d10576d
//   Taken: a short, plain message once it is queued, saying it is on its way.
// - Podia — https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2
//   Taken: the sent count shown as "x of y" beside the status.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { StatusBadge } from '@/designs/06-studio-lists/parts/status-badge';
import { formatCount } from '@/designs/mock/studio';
import { CampaignStatus } from './parts/campaign-status';
import { EditorBackdrop } from './parts/editor-backdrop';
import {
	actionLabel,
	AudienceLine,
	ConfirmText,
	confirmTitle,
	TestSend,
	WhenChoice
} from './parts/flow-parts';
import { usePublishFlow, type PublishFlow } from './parts/publish-flow';

/** Once published, one quiet line under the bar keeps the status in view with the panel closed. */
function StatusLine({ flow }: { flow: PublishFlow }) {
	if (!flow.status) return null;
	return (
		<output className="flex items-center justify-center gap-2 pb-2 text-sm">
			<StatusBadge status={flow.status} className="bg-background" />
			<span className="text-muted-foreground tabular-nums">
				{flow.delivered !== null && flow.status !== 'failed'
					? `${formatCount(flow.delivered)} of ${flow.audienceLabel} delivered`
					: flow.status === 'scheduled'
						? `Goes out ${flow.whenLabel}`
						: 'Nothing was delivered'}
			</span>
		</output>
	);
}

export default function StayInTheEditor() {
	const flow = usePublishFlow();
	const [open, setOpen] = useState(true);

	return (
		<EditorBackdrop
			flow={flow}
			banner={<StatusLine flow={flow} />}
			publish={
				<Popover open={open} onOpenChange={setOpen}>
					<PopoverTrigger render={<Button size="sm" />}>
						{flow.status ? 'Status' : 'Publish'}
					</PopoverTrigger>
					<PopoverContent
						align="end"
						sideOffset={8}
						className="grid w-96 max-w-[calc(100vw-1rem)] gap-4"
					>
						{flow.stage === 'setup' ? (
							<>
								<h2 className="text-base font-semibold">When should it go out?</h2>
								<WhenChoice flow={flow} />
								<AudienceLine flow={flow} />
								<div className="flex items-center justify-between gap-3">
									<TestSend flow={flow} />
									<Button onClick={flow.review}>Continue</Button>
								</div>
							</>
						) : flow.stage === 'confirm' ? (
							<>
								<h2 className="text-base font-semibold">{confirmTitle(flow)}</h2>
								<ConfirmText flow={flow} />
								<div className="grid grid-cols-2 gap-2">
									<Button variant="secondary" onClick={flow.back}>
										Back
									</Button>
									<Button onClick={flow.publish}>{actionLabel(flow)}</Button>
								</div>
							</>
						) : (
							<CampaignStatus flow={flow} compact />
						)}
					</PopoverContent>
				</Popover>
			}
		/>
	);
}

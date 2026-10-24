// The chosen editor (07), reduced to its bar and preview, as the place publishing starts from.
import { ChevronLeftIcon } from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { StagePicker } from './flow-parts';
import type { PublishFlow } from './publish-flow';

export function EditorBackdrop({
	flow,
	publish,
	banner
}: {
	flow: PublishFlow;
	publish: React.ReactNode;
	banner?: React.ReactNode;
}) {
	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="flex h-14 shrink-0 items-center gap-2 px-3">
				<Button variant="ghost" size="icon-sm" aria-label="Back to promotions">
					<ChevronLeftIcon />
				</Button>
				<h1 className="min-w-0 truncate text-sm font-medium">{flow.title}</h1>
				<div className="ms-auto flex items-center gap-2">
					<span className="max-md:hidden">
						<StagePicker flow={flow} />
					</span>
					{publish}
				</div>
			</header>
			{banner}
			<main className="min-h-0 flex-1 p-2 pt-0">
				<div className="mx-auto h-full max-w-3xl overflow-hidden rounded-2xl border bg-background shadow-sm">
					<PromotionFrame promotion={flow.promotion} title={`Preview of ${flow.title}`} />
				</div>
			</main>
		</div>
	);
}

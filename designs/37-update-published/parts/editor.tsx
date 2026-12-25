// The studio editor (07) with the corrected promotion, and what is the same in every option: the
// line above the preview, and a brand that isn't verified waiting for its update to be approved.
import { HourglassIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorPage } from '@/designs/35-recurring-campaigns/parts/editor-page';
import { corrected } from './story';

export function Editor({
	actions,
	onBack,
	children
}: {
	actions: React.ReactNode;
	onBack: () => void;
	children?: React.ReactNode;
}) {
	return (
		<EditorPage promotion={corrected} back="Back to promotions" onBack={onBack} actions={actions}>
			{children}
		</EditorPage>
	);
}

/** What just happened, above the preview. */
export function Outcome({ children }: { children: React.ReactNode }) {
	return (
		<output className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-4 py-3 text-sm">
			{children}
		</output>
	);
}

/** An update from a brand that isn't verified is checked first, as its sends are. */
export function Held({ onBack }: { onBack: () => void }) {
	return (
		<Editor
			onBack={onBack}
			actions={
				<Button size="sm" disabled>
					<HourglassIcon /> In review
				</Button>
			}
		>
			<Outcome>
				<span>
					Unicorn Email is checking your update. Followers keep the version they have until it’s
					approved.
				</span>
				<Button size="sm" variant="outline" onClick={onBack}>
					Take it back
				</Button>
			</Outcome>
		</Editor>
	);
}

'use client';

// The design's own controls: whose view the page shows. Not part of the design.
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

/**
 * The owner manages the team; a designer sees it without controls; the invitee gets the email,
 * then opens its link.
 */
export type View = 'owner' | 'designer' | 'email' | 'invitee';

export function Controls({ view, onView }: { view: View; onView: (view: View) => void }) {
	return (
		<fieldset
			aria-label="Design controls"
			className="fixed end-4 bottom-16 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 rounded-lg border bg-background p-2 shadow-md [&>*]:m-0"
		>
			<ToggleGroup
				variant="outline"
				size="sm"
				value={[view]}
				onValueChange={(value) => value[0] && onView(value[0] as View)}
				aria-label="Whose view"
			>
				<ToggleGroupItem value="owner">Owner</ToggleGroupItem>
				<ToggleGroupItem value="designer">Designer</ToggleGroupItem>
				<ToggleGroupItem value="email">Invite email</ToggleGroupItem>
				<ToggleGroupItem value="invitee">Invitee</ToggleGroupItem>
			</ToggleGroup>
		</fieldset>
	);
}

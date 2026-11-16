'use client';

// The design's own controls: whose view, and who the visitor is. Not part of the design.
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Visitor } from './follow-page';

export type View = 'publisher' | 'visitor';

export function Controls({
	view,
	onView,
	visitor,
	onVisitor
}: {
	view: View;
	onView: (view: View) => void;
	visitor: Visitor;
	onVisitor: (visitor: Visitor) => void;
}) {
	return (
		<fieldset
			aria-label="Design controls"
			className="fixed end-4 bottom-16 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 rounded-lg border bg-background p-2 shadow-md [&>*]:m-0"
		>
			{view === 'visitor' ? (
				<ToggleGroup
					variant="outline"
					size="sm"
					value={[visitor]}
					onValueChange={(value) => value[0] && onVisitor(value[0] as Visitor)}
					aria-label="Who opens the link"
				>
					<ToggleGroupItem value="new">New to Unicorn Email</ToggleGroupItem>
					<ToggleGroupItem value="reader">Already a reader</ToggleGroupItem>
				</ToggleGroup>
			) : null}
			<ToggleGroup
				variant="outline"
				size="sm"
				value={[view]}
				onValueChange={(value) => value[0] && onView(value[0] as View)}
				aria-label="Whose view"
			>
				<ToggleGroupItem value="publisher">Publisher</ToggleGroupItem>
				<ToggleGroupItem value="visitor">Visitor</ToggleGroupItem>
			</ToggleGroup>
		</fieldset>
	);
}

'use client';

// The design's own controls: whose view, which notice, and where the appeal stands. Not part of
// the design.
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { appealLabels, appealStatuses, type Appeal, type NoticeKind } from './appeals';

export type View = 'publisher' | 'admin';

export function Controls({
	appeal,
	view,
	onView
}: {
	appeal: Appeal;
	view: View;
	onView: (view: View) => void;
}) {
	return (
		<fieldset
			aria-label="Design controls"
			className="fixed end-4 bottom-16 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 rounded-lg border bg-background p-2 shadow-md [&>*]:m-0"
		>
			<ToggleGroup
				variant="outline"
				size="sm"
				value={[appeal.kind]}
				onValueChange={(value) => value[0] && appeal.setKind(value[0] as NoticeKind)}
				aria-label="Which notice"
			>
				<ToggleGroupItem value="takedown">Takedown</ToggleGroupItem>
				<ToggleGroupItem value="suspension">Suspension</ToggleGroupItem>
			</ToggleGroup>
			<select
				aria-label="Where the appeal stands"
				className="h-7 rounded-md border bg-background px-2 text-xs"
				value={appeal.status}
				onChange={(event) => appeal.setStatus(event.target.value as Appeal['status'])}
			>
				{appealStatuses.map((status) => (
					<option key={status} value={status}>
						{appealLabels[status]}
					</option>
				))}
			</select>
			<ToggleGroup
				variant="outline"
				size="sm"
				value={[view]}
				onValueChange={(value) => value[0] && onView(value[0] as View)}
				aria-label="Whose view"
			>
				<ToggleGroupItem value="publisher">Publisher</ToggleGroupItem>
				<ToggleGroupItem value="admin">Admin</ToggleGroupItem>
			</ToggleGroup>
		</fieldset>
	);
}

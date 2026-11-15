'use client';

// Each option shows the same request from three sides; this switches between them.
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export const views = ['publisher', 'admin', 'reader'] as const;
export type View = (typeof views)[number];
const labels: Record<View, string> = {
	publisher: 'Publisher',
	admin: 'Admin',
	reader: 'Reader'
};

export function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
	return (
		<ToggleGroup
			variant="outline"
			size="sm"
			value={[view]}
			onValueChange={(value) => value[0] && onChange(value[0] as View)}
			aria-label="Whose view"
		>
			{views.map((v) => (
				<ToggleGroupItem key={v} value={v}>
					{labels[v]}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

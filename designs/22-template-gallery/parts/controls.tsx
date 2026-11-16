'use client';

// The design's own controls: which screen to show. Not part of the design.
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export function Controls<T extends string>({
	value,
	onChange,
	views
}: {
	value: T;
	onChange: (view: T) => void;
	views: { value: T; label: string }[];
}) {
	return (
		<fieldset
			aria-label="Design controls"
			className="fixed end-4 bottom-16 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 rounded-lg border bg-background p-2 shadow-md [&>*]:m-0"
		>
			<ToggleGroup
				variant="outline"
				size="sm"
				value={[value]}
				onValueChange={(next) => next[0] && onChange(next[0] as T)}
				aria-label="Screen"
			>
				{views.map((v) => (
					<ToggleGroupItem key={v.value} value={v.value}>
						{v.label}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</fieldset>
	);
}

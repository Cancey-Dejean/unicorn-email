'use client';

// Switches between the three surfaces this group covers. In the app these are separate places
// (the inbox, Subscriptions and Discover in the sidebar); the tabs only stand in for that here.
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isSurface, surfaces, type Surface } from './publishers-state';

export function SurfaceTabs({
	value,
	onChange
}: {
	value: Surface;
	onChange: (value: Surface) => void;
}) {
	return (
		<Tabs value={value} onValueChange={(next) => isSurface(next) && onChange(next)}>
			<TabsList aria-label="Surface">
				{surfaces.map((surface) => (
					<TabsTrigger
						key={surface.value}
						value={surface.value}
						className="max-sm:px-1.5 max-sm:text-xs"
					>
						{surface.label}
					</TabsTrigger>
				))}
			</TabsList>
		</Tabs>
	);
}

'use client';

// Switches between the surfaces this group covers. In the app these are the sidebar's Dashboard,
// Promotions and Templates links; the tabs only stand in for that here.
import { PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const studioSurfaces = ['Dashboard', 'Promotions', 'Templates'] as const;
export type StudioSurface = (typeof studioSurfaces)[number];

const isSurface = (value: unknown): value is StudioSurface =>
	studioSurfaces.some((s) => s === value);

/** The surface tabs and the New promotion button every option puts in the header. */
export function StudioActions({
	value,
	onChange
}: {
	value: StudioSurface;
	onChange: (value: StudioSurface) => void;
}) {
	return (
		<>
			<Tabs
				value={value}
				onValueChange={(next) => isSurface(next) && onChange(next)}
				className="min-w-0"
			>
				<TabsList aria-label="Surface" className="max-w-full justify-start overflow-x-auto">
					{studioSurfaces.map((surface) => (
						<TabsTrigger key={surface} value={surface} className="max-sm:px-1.5 max-sm:text-xs">
							{surface}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
			<Button size="sm" className="shrink-0">
				<PlusIcon />
				<span className="max-sm:sr-only">New promotion</span>
			</Button>
		</>
	);
}

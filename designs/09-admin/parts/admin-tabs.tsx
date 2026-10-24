'use client';

// Switches between the surfaces this group covers. In the app these are the sidebar's Publishers,
// Promotions and Audit log links; the tabs only stand in for that here.
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const adminSurfaces = ['Publishers', 'Promotions', 'Audit log'] as const;
export type AdminSurface = (typeof adminSurfaces)[number];

const isSurface = (value: unknown): value is AdminSurface => adminSurfaces.some((s) => s === value);

export function AdminTabs({
	value,
	onChange
}: {
	value: AdminSurface;
	onChange: (value: AdminSurface) => void;
}) {
	return (
		<Tabs
			value={value}
			onValueChange={(next) => isSurface(next) && onChange(next)}
			className="min-w-0"
		>
			<TabsList aria-label="Surface" className="max-w-full justify-start overflow-x-auto">
				{adminSurfaces.map((surface) => (
					<TabsTrigger key={surface} value={surface} className="max-sm:px-1.5 max-sm:text-xs">
						{surface}
					</TabsTrigger>
				))}
			</TabsList>
		</Tabs>
	);
}

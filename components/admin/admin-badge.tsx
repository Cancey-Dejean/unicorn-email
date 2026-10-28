// One treatment per publisher or promotion status, from the chosen design (09): an icon and a
// word, never colour alone.
import { BanIcon, CircleCheckIcon, ClockIcon, EyeOffIcon, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export const adminStatusInfo = {
	pending: { label: 'Waiting', icon: ClockIcon, className: 'text-amber-700 dark:text-amber-400' },
	approved: {
		label: 'Approved',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	},
	suspended: { label: 'Suspended', icon: BanIcon, className: 'text-destructive' },
	active: {
		label: 'Live',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	},
	removed: { label: 'Taken down', icon: EyeOffIcon, className: 'text-destructive' }
} satisfies Record<string, { label: string; icon: LucideIcon; className: string }>;

export type AdminStatus = keyof typeof adminStatusInfo;

export function AdminBadge({ status, className }: { status: AdminStatus; className?: string }) {
	const info = adminStatusInfo[status];
	return (
		<Badge variant="outline" className={cn('gap-1', info.className, className)}>
			<info.icon />
			{info.label}
		</Badge>
	);
}

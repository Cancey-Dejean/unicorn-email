// Why an item is in the queue: an icon and a word, never colour alone.
import { FlagIcon, SendIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { kindInfo, type QueueKind } from './queue';

const look: Record<QueueKind, { icon: LucideIcon; className: string }> = {
	held: { icon: SendIcon, className: 'text-sky-700 dark:text-sky-400' },
	reported: { icon: FlagIcon, className: 'text-destructive' },
	flagged: { icon: TriangleAlertIcon, className: 'text-amber-700 dark:text-amber-400' }
};

export function KindBadge({ kind, className }: { kind: QueueKind; className?: string }) {
	const { icon: Icon, className: tone } = look[kind];
	return (
		<Badge variant="outline" className={cn('gap-1', tone, className)}>
			<Icon />
			{kindInfo[kind].label}
		</Badge>
	);
}

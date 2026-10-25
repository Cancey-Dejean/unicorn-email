// Marks a test send (issue 50), which only the member who sent it receives, so it is never
// mistaken for a real promotion.
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function TestBadge({ className }: { className?: string }) {
	return (
		<Badge variant="outline" className={cn('shrink-0 align-middle', className)}>
			Test
		</Badge>
	);
}

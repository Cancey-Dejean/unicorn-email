// The verified mark readers see beside a publisher's name: an icon with a word for screen
// readers, never colour alone. The same treatment earlier designs used.
import { BadgeCheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VerifiedMark({ className }: { className?: string }) {
	return (
		<>
			<BadgeCheckIcon
				aria-hidden
				className={cn('size-4 shrink-0 text-emerald-700 dark:text-emerald-400', className)}
			/>
			<span className="sr-only">Verified</span>
		</>
	);
}

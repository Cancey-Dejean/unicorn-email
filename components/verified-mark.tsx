// The verified mark beside a publisher's name (issue 65, design 16): an icon with the word for
// screen readers, never colour alone. `label` also shows the word.
import { BadgeCheckIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VerifiedMark({ className, label }: { className?: string; label?: boolean }) {
	return (
		<>
			<BadgeCheckIcon
				aria-hidden
				className={cn('size-4 shrink-0 text-emerald-700 dark:text-emerald-400', className)}
			/>
			{label ? (
				<span className="text-xs font-normal text-emerald-700 dark:text-emerald-400">Verified</span>
			) : (
				<span className="sr-only">Verified</span>
			)}
		</>
	);
}

/** The A, B or C that a subject goes by. */
import { cn } from '@/lib/utils';
import { letters } from './subjects';

export function Letter({ index, strong = false }: { index: number; strong?: boolean }) {
	return (
		<span
			className={cn(
				'inline-flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold',
				strong && 'border-primary bg-primary text-primary-foreground'
			)}
		>
			{letters[index]}
		</span>
	);
}

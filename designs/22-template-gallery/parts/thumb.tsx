// A live, scaled-down preview of a template, a past promotion or a snippet, rendered through the
// same sandboxed frame readers get.
import { PromotionFrame } from '@/components/promotion-frame';
import type { PromotionSource } from '@/lib/promotion-document';
import { cn } from '@/lib/utils';

export function Thumb({
	source,
	name,
	className,
	scale = 'quarter'
}: {
	source: PromotionSource;
	name: string;
	className?: string;
	/** A snippet is short, so it shows at half size in a shorter box. */
	scale?: 'quarter' | 'half';
}) {
	return (
		<div
			className={cn(
				'relative overflow-hidden rounded-md border bg-white',
				scale === 'quarter' ? 'aspect-4/3' : 'aspect-[3/1]',
				className
			)}
		>
			<div
				className={cn(
					'pointer-events-none absolute start-0 top-0 origin-top-left',
					scale === 'quarter' ? 'size-[400%] scale-25' : 'size-[200%] scale-50'
				)}
			>
				<PromotionFrame
					promotion={source}
					title={`Preview of ${name}`}
					tabIndex={-1}
					aria-hidden="true"
				/>
			</div>
		</div>
	);
}

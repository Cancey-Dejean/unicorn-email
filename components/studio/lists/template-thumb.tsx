// A live, scaled-down preview of a template or draft, through the same sandboxed frame (06).
import { PromotionFrame } from '@/components/promotion-frame';
import type { PromotionSource } from '@/lib/promotion-document';
import { cn } from '@/lib/utils';

export function TemplateThumb({
	source,
	name,
	className
}: {
	source: PromotionSource;
	name: string;
	className?: string;
}) {
	return (
		<div
			className={cn('relative aspect-4/3 overflow-hidden rounded-md border bg-white', className)}
		>
			{/* Rendered at 4x size and scaled to a quarter, so it reads as a miniature of the real thing. */}
			<div className="pointer-events-none absolute start-0 top-0 size-[400%] origin-top-left scale-25">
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

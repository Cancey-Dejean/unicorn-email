// A live, scaled-down preview of a template, rendered through the same sandboxed frame.
import { PromotionFrame } from '@/components/promotion-frame';
import { cn } from '@/lib/utils';
import type { StudioTemplate } from '@/designs/mock/studio';

export function TemplateThumb({
	template,
	className
}: {
	template: StudioTemplate;
	className?: string;
}) {
	return (
		<div
			className={cn('relative aspect-4/3 overflow-hidden rounded-md border bg-white', className)}
		>
			{/* Rendered at 4x size and scaled to a quarter, so it reads as a miniature of the real thing. */}
			<div className="pointer-events-none absolute start-0 top-0 size-[400%] origin-top-left scale-25">
				<PromotionFrame
					promotion={template.source}
					title={`Preview of the ${template.name} template`}
					tabIndex={-1}
					aria-hidden="true"
				/>
			</div>
		</div>
	);
}

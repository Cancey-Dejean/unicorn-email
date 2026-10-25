// A designer's draft, shown as readers would get it once published: sanitized with the same
// policy as render artifacts (issue 44), then rendered by the reader's own `PromotionFrame`.
import { PromotionFrame } from '@/components/promotion-frame';
import { sanitizedForPreview } from '@/lib/sanitized-preview';

export function DraftFrame({ promotion, ...props }: React.ComponentProps<typeof PromotionFrame>) {
	return <PromotionFrame promotion={sanitizedForPreview(promotion)} {...props} />;
}

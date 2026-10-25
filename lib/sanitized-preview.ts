import { sanitizePromotion } from '@/convex/lib/sanitize';
import type { PromotionSource } from './promotion-document';

/**
 * A draft as the sanitizer would store it, for the studio's previews. A draft too large to
 * sanitize shows as empty; the editor already refuses source past the limit.
 */
export function sanitizedForPreview(source: PromotionSource): PromotionSource {
	const result = sanitizePromotion(source);
	return result.ok ? { html: result.html, css: result.css } : { html: '', css: '' };
}

import {
	buildPromotionDocument,
	promotionFrameSandbox,
	type PromotionSource
} from '@/convex/lib/promotionDocument';
import { assetOrigin } from './studio';

export { promotionFrameSandbox, type PromotionSource };

/**
 * Wraps a promotion in the complete HTML document rendered by `PromotionFrame`, with the app's
 * asset origin. The document itself is built in `convex/lib/promotionDocument.ts`, shared with the
 * content origin.
 *
 * This does not sanitize. `html` and `css` must be a stored render artifact, or a draft passed
 * through the same sanitizer (`convex/lib/sanitize`), as the studio's previews do.
 */
export function promotionDocument(source: PromotionSource): string {
	return buildPromotionDocument(source, assetOrigin);
}

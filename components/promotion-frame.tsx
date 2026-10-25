// Renders a promotion's untrusted HTML and CSS in isolation. Used by the reading pane, the
// immersive reader and the studio preview so all three show exactly the same thing.
//
// The sandbox grants no `allow-scripts` and no `allow-same-origin`: the content cannot run code
// and gets an opaque origin with no access to the app's cookies, storage or DOM. The two popup
// flags only let a link the reader clicks open in a new tab instead of replacing the promotion
// inside the frame. See docs/adr/002-content-trust-boundary.md.
//
// The frame fills its container and scrolls internally; without scripts it cannot report its
// content height, so give the container a height.
import {
	promotionDocument,
	promotionFrameSandbox,
	type PromotionSource
} from '@/lib/promotion-document';
import { cn } from '@/lib/utils';

type PromotionFrameProps = Omit<
	React.ComponentProps<'iframe'>,
	'src' | 'srcDoc' | 'sandbox' | 'title'
> & {
	promotion: PromotionSource;
	/** Accessible name, e.g. "Promotion from Alder & Oak: The Autumn Table". */
	title: string;
};

export function PromotionFrame({ promotion, title, className, ...props }: PromotionFrameProps) {
	return (
		<iframe
			title={title}
			srcDoc={promotionDocument(promotion)}
			sandbox={promotionFrameSandbox}
			referrerPolicy="no-referrer"
			loading="lazy"
			data-slot="promotion-frame"
			className={cn('block size-full border-0 bg-white', className)}
			{...props}
		/>
	);
}

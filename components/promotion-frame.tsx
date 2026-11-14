// Renders a promotion's untrusted HTML and CSS in isolation. Used by the reading pane, the
// immersive reader and the studio preview so all three show exactly the same thing.
//
// The sandbox grants no `allow-scripts` and no `allow-same-origin`: the content cannot run code
// and gets an opaque origin with no access to the app's cookies, storage or DOM. The two popup
// flags only let a link the reader clicks open in a new tab instead of replacing the promotion
// inside the frame. See docs/adr/002-content-trust-boundary.md.
//
// With a signed `src`, published promotions load from the content origin (issues 61 and 62), a
// different site that never receives the app's cookies, under the same sandbox. Without one, as
// for studio drafts or with the `contentOrigin` flag off, the document is rendered in place with
// `srcdoc`.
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
	/** A signed content-origin link (`useContentLink`); without one, `promotion` renders in place. */
	src?: string | null;
	/** The link is still being fetched: holds the frame empty rather than loading it twice. */
	pending?: boolean;
};

export function PromotionFrame({
	promotion,
	title,
	src,
	pending,
	className,
	...props
}: PromotionFrameProps) {
	if (pending) {
		return <div data-slot="promotion-frame" className={cn('size-full bg-white', className)} />;
	}
	return (
		<iframe
			title={title}
			{...(src ? { src } : { srcDoc: promotionDocument(promotion) })}
			sandbox={promotionFrameSandbox}
			referrerPolicy="no-referrer"
			loading="lazy"
			data-slot="promotion-frame"
			className={cn('block size-full border-0 bg-white', className)}
			{...props}
		/>
	);
}

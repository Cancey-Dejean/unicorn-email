'use client';

// One public email: its title, brand and date above it, Copy link, and the promotion itself in
// PromotionFrame, exactly as followers see it in their inbox.
import { CheckIcon, LinkIcon } from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { emailFrameTitle, type PublicEmail } from './brands-data';
import type { BrandsState } from './brands-state';

export function CopyLinkButton({
	state,
	email,
	size = 'sm'
}: {
	state: BrandsState;
	email: PublicEmail;
	size?: React.ComponentProps<typeof Button>['size'];
}) {
	const copied = state.copied === email.id;
	return (
		<Button variant="outline" size={size} onClick={() => state.copyLink(email)}>
			{copied ? <CheckIcon /> : <LinkIcon />}
			{copied ? 'Link copied' : 'Copy link'}
		</Button>
	);
}

/** The email's header and frame. The frame fills what's left of the container's height. */
export function EmailView({
	state,
	email,
	showBrand = true,
	actions,
	className,
	headerClassName
}: {
	state: BrandsState;
	email: PublicEmail;
	showBrand?: boolean;
	actions?: React.ReactNode;
	className?: string;
	/** For room beside the header, such as a dialog's close button. */
	headerClassName?: string;
}) {
	return (
		<article className={cn('flex h-full flex-col', className)} aria-label={email.title}>
			<header
				className={cn('flex flex-wrap items-start gap-3 border-b px-5 py-4', headerClassName)}
			>
				<div className="min-w-0 flex-1">
					<h2 className="text-lg font-semibold">{email.title}</h2>
					<p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
						{showBrand ? (
							<>
								<PublisherAvatar publisher={email.brand} className="size-5" />
								<span className="font-medium text-foreground">{email.brand.name}</span>
								<span aria-hidden="true">·</span>
							</>
						) : null}
						<span>{email.date}</span>
					</p>
				</div>
				<div className="flex items-center gap-2">
					{actions}
					<CopyLinkButton state={state} email={email} />
				</div>
			</header>
			<div className="min-h-0 flex-1 bg-muted p-4">
				<div className="h-full overflow-hidden rounded-lg border shadow-xs">
					<PromotionFrame
						key={email.id}
						promotion={email.promotion}
						title={emailFrameTitle(email)}
					/>
				</div>
			</div>
		</article>
	);
}

/** A live, scaled-down preview of an email, through the same sandboxed frame. */
export function EmailThumb({ email, className }: { email: PublicEmail; className?: string }) {
	return (
		<div
			className={cn('relative aspect-3/4 overflow-hidden rounded-md border bg-white', className)}
		>
			{/* Rendered at 3x size and scaled to a third, so it reads as a miniature of the real thing. */}
			<div className="pointer-events-none absolute start-0 top-0 size-[300%] origin-top-left scale-[33.333%]">
				<PromotionFrame
					promotion={email.promotion}
					title={`Preview of ${email.title}`}
					tabIndex={-1}
					aria-hidden="true"
				/>
			</div>
		</div>
	);
}

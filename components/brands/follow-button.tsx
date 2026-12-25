'use client';

// Follow on the public brand pages (design 12): Follow or Following once signed in, through the
// consent dialog (04); Sign up to follow for a visitor, which asks them to make an account and
// brings them back to this page with the consent dialog open, so they still agree to follow.
import { useAuth } from '@clerk/nextjs';
import { CheckIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import type { Confirming, FollowablePublisher } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { authHref } from '@/lib/auth-links';

/** The query parameter that asks a page to offer following a brand, by slug. */
export const followParam = 'follow';

/**
 * Whether to offer Follow or Sign up to follow. The browser's session wins once Clerk has loaded:
 * the server can render a signed-in person as signed out (seen in CI on a client navigation), and
 * they'd be asked to make an account they already have. Until then, what the server rendered.
 */
export function useSignedIn(onServer: boolean) {
	const { isLoaded, isSignedIn } = useAuth();
	return isLoaded ? isSignedIn : onServer;
}

export function FollowButton({
	name,
	signedIn,
	following,
	onClick,
	size = 'sm'
}: {
	name: string;
	signedIn: boolean;
	following: boolean;
	onClick: () => void;
	size?: React.ComponentProps<typeof Button>['size'];
}) {
	if (!signedIn) {
		return (
			<Button size={size} onClick={onClick}>
				<PlusIcon />
				Sign up to follow
				<span className="sr-only"> {name}</span>
			</Button>
		);
	}
	return (
		<Button
			size={size}
			variant={following ? 'outline' : 'default'}
			aria-pressed={following}
			onClick={onClick}
		>
			{following ? <CheckIcon /> : <PlusIcon />}
			{following ? 'Following' : 'Follow'}
			<span className="sr-only"> {name}</span>
		</Button>
	);
}

/**
 * Shown when a visitor tries to follow. Both ways in come back to `returnTo` with the brand in
 * `followParam`, where the page asks them to confirm following.
 */
export function SignUpPrompt({
	brand,
	returnTo,
	onClose
}: {
	brand: { name: string; slug: string } | null;
	returnTo: string;
	onClose: () => void;
}) {
	const back = brand
		? `${returnTo}?${new URLSearchParams({ [followParam]: brand.slug })}`
		: returnTo;
	return (
		<Dialog open={brand !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-sm">
				{brand ? (
					<>
						<DialogHeader className="items-center text-center">
							<PublisherAvatar name={brand.name} className="size-12" />
							<DialogTitle>Follow {brand.name}</DialogTitle>
							<DialogDescription>
								Make a free account and their emails arrive in your Unicorn Email inbox, including
								the ones only followers get. Nothing is sent to your email address unless you turn
								on email notifications.
							</DialogDescription>
						</DialogHeader>
						<DialogFooter className="flex-col gap-2 sm:flex-col">
							<Button nativeButton={false} render={<Link href={authHref('sign-up', back)} />}>
								Sign up and follow
							</Button>
							<Button
								variant="ghost"
								nativeButton={false}
								render={<Link href={authHref('sign-in', back)} />}
							>
								I have an account: sign in
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

/**
 * Back from Sign up to follow, signed in: asks to confirm following the brand named in the
 * address, then drops it from the address. Following still needs their consent.
 */
export function useFollowOnReturn(
	brands: { brand: FollowablePublisher & { slug: string }; following: boolean }[],
	signedIn: boolean,
	ask: (confirming: Confirming) => void
) {
	const slug = useSearchParams().get(followParam);
	const pathname = usePathname();
	const router = useRouter();
	useEffect(() => {
		if (slug === null || !signedIn) return;
		const listed = brands.find((b) => b.brand.slug === slug);
		if (listed && !listed.following) ask({ publisher: listed.brand, action: 'follow' });
		router.replace(pathname, { scroll: false });
	}, [slug, signedIn, brands, ask, pathname, router]);
}

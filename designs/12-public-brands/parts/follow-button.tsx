'use client';

// Follow for someone signed in; Sign up to follow for a visitor, which asks them to make an
// account first. In the app, following goes through the consent dialog (04) once they're in.
import { CheckIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import type { Brand } from './brands-data';
import type { BrandsState } from './brands-state';

export function FollowButton({
	state,
	brand,
	size = 'sm',
	className
}: {
	state: BrandsState;
	brand: Brand;
	size?: React.ComponentProps<typeof Button>['size'];
	className?: string;
}) {
	if (!state.signedIn) {
		return (
			<Button size={size} className={className} onClick={() => state.toggleFollow(brand)}>
				<PlusIcon />
				Sign up to follow
				<span className="sr-only"> {brand.name}</span>
			</Button>
		);
	}
	const following = state.isFollowing(brand);
	return (
		<Button
			size={size}
			variant={following ? 'outline' : 'default'}
			className={className}
			aria-pressed={following}
			onClick={() => state.toggleFollow(brand)}
		>
			{following ? <CheckIcon /> : <PlusIcon />}
			{following ? 'Following' : 'Follow'}
			<span className="sr-only"> {brand.name}</span>
		</Button>
	);
}

/** Shown when a visitor tries to follow. Signing up brings them back here, following. */
export function SignUpPrompt({ state }: { state: BrandsState }) {
	const brand = state.signUpFor;
	return (
		<Dialog open={brand !== null} onOpenChange={(open) => !open && state.closeSignUp()}>
			<DialogContent className="sm:max-w-sm">
				{brand ? (
					<>
						<DialogHeader className="items-center text-center">
							<PublisherAvatar publisher={brand} className="size-12" />
							<DialogTitle>Follow {brand.name}</DialogTitle>
							<DialogDescription>
								Make a free account and their emails arrive in your Unicorn Email inbox, including
								the ones only followers get. Nothing is sent to your email address.
							</DialogDescription>
						</DialogHeader>
						<DialogFooter className="flex-col gap-2 sm:flex-col">
							<Button onClick={state.finishSignUp}>Sign up and follow</Button>
							<Button variant="ghost" onClick={state.finishSignUp}>
								I have an account: sign in
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

'use client';

// The join page for a team invite (issue 69, design 21). Signed out, it offers sign up or sign
// in and comes back here; signed in with the invited address, Join the team or Decline; signed
// in as someone else, it says whose invite it is. The server checks the address again.
import { useClerk, useUser } from '@clerk/nextjs';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { chooseStudioPublisher } from '@/components/studio/lists/use-studio-publisher';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { joinPath, normalizeEmail, roleInfo } from '@/convex/lib/team';
import { authHref } from '@/lib/auth-links';
import { forgetThisDevice } from '@/lib/offline/store';

const errors: Record<string, string> = {
	WRONG_ACCOUNT: 'This invite is for another address.',
	EXPIRED: 'This invite has expired.',
	NOT_WAITING: 'This invite isn’t waiting any more.'
};

function Card({ name, children }: { name?: string; children: React.ReactNode }) {
	return (
		<main className="grid min-h-svh place-items-center bg-muted/40 p-4">
			<div className="grid w-full max-w-sm justify-items-center gap-4 rounded-xl border bg-background p-6 text-center shadow-sm">
				{name ? <PublisherAvatar name={name} className="size-14" /> : null}
				{children}
			</div>
		</main>
	);
}

export function JoinPage({ token }: { token: string }) {
	const router = useRouter();
	const { isLoading, isAuthenticated } = useConvexAuth();
	const { user } = useUser();
	const { signOut } = useClerk();
	const invite = useQuery(api.team.invitation, { token });
	const accept = useMutation(api.team.accept);
	const decline = useMutation(api.team.decline);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [declined, setDeclined] = useState(false);

	if (invite === undefined || isLoading) {
		return (
			<Card>
				<Skeleton className="size-14 rounded-full" />
				<Skeleton className="h-6 w-56" />
				<Skeleton className="h-16 w-full" />
			</Card>
		);
	}
	if (invite === null) {
		return (
			<Card>
				<h1 className="text-lg font-semibold">This invite link doesn’t work</h1>
				<p className="text-sm text-muted-foreground">
					Check you have the whole link, or ask whoever invited you to send it again.
				</p>
			</Card>
		);
	}

	const { publisherName, inviterName, email, role, roleSentence, state } = invite;
	const here = joinPath(token);
	const openStudio = (
		<Button nativeButton={false} render={<Link href="/studio" />}>
			Open the studio
		</Button>
	);

	if (invite.member || state === 'accepted') {
		return (
			<Card name={publisherName}>
				<h1 className="text-lg font-semibold">
					{invite.member ? `You’re on the ${publisherName} team` : 'This invite was used'}
				</h1>
				<p className="text-sm text-muted-foreground">
					{invite.member
						? 'Switch to them from the top of the studio’s sidebar.'
						: `Ask ${inviterName} to invite you again if you need to join.`}
				</p>
				{invite.member ? openStudio : null}
			</Card>
		);
	}
	if (declined || state !== 'waiting') {
		const words = {
			declined: 'You declined this invite.',
			withdrawn: `${inviterName} withdrew this invite.`,
			expired: 'This invite has expired.'
		} as const;
		return (
			<Card name={publisherName}>
				<h1 className="text-lg font-semibold">
					{declined ? words.declined : words[state as keyof typeof words]}
				</h1>
				<p className="text-sm text-muted-foreground">
					{state === 'expired'
						? `Ask ${inviterName} to send it again: that gives it another 14 days.`
						: `Nothing changed. Ask ${inviterName} if you need another invite.`}
				</p>
			</Card>
		);
	}

	const heading = (
		<>
			<h1 className="text-lg font-semibold">
				Join {publisherName} as {roleInfo[role].label.toLowerCase()}
			</h1>
			<p className="text-sm text-muted-foreground">
				{inviterName} invited you. {roleSentence}
			</p>
		</>
	);

	if (!isAuthenticated) {
		return (
			<Card name={publisherName}>
				{heading}
				<div className="grid w-full gap-2">
					<Button nativeButton={false} render={<Link href={authHref('sign-up', here)} />}>
						Sign up to join
					</Button>
					<Button
						variant="ghost"
						nativeButton={false}
						render={<Link href={authHref('sign-in', here)} />}
					>
						I have an account: sign in
					</Button>
				</div>
				<p className="text-xs text-muted-foreground">
					Use {email}: the invite is for that address.
				</p>
			</Card>
		);
	}

	const yourEmail = invite.yourEmail ?? user?.primaryEmailAddress?.emailAddress ?? null;
	if (yourEmail && normalizeEmail(yourEmail) !== email) {
		return (
			<Card name={publisherName}>
				{heading}
				<p className="rounded-md border p-3 text-sm">
					This invite is for <span className="font-medium">{email}</span>, and you’re signed in as{' '}
					<span className="font-medium">{yourEmail}</span>.
				</p>
				<Button
					variant="outline"
					onClick={() =>
						void forgetThisDevice().then(() => signOut({ redirectUrl: authHref('sign-in', here) }))
					}
				>
					Sign in as {email}
				</Button>
			</Card>
		);
	}

	const join = async () => {
		setBusy(true);
		try {
			const publisherId = await accept({ token });
			chooseStudioPublisher(publisherId);
			router.push('/studio');
		} catch (e) {
			setError(
				(e instanceof ConvexError && errors[(e.data as { code?: string }).code ?? '']) ||
					'Something went wrong. Try again.'
			);
			setBusy(false);
		}
	};
	const no = async () => {
		setBusy(true);
		try {
			await decline({ token });
			setDeclined(true);
		} catch {
			setError('Something went wrong. Try again.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<Card name={publisherName}>
			{heading}
			<div className="grid w-full gap-2">
				<Button disabled={busy} onClick={join}>
					Join the team
				</Button>
				<Button variant="ghost" disabled={busy} onClick={no}>
					Decline
				</Button>
			</div>
			{error ? (
				<p role="alert" className="text-sm text-destructive">
					{error}
				</p>
			) : (
				<p className="text-xs text-muted-foreground">
					Signed in as {yourEmail ?? email}. The invite lasts 14 days.
				</p>
			)}
		</Card>
	);
}

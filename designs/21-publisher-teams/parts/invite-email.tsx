'use client';

// The invite email, as the invitee's mail app shows it. In the app it is a React Email template
// sent through Resend from invites@unicornemail.com, with no open or click tracking. Light
// colours whatever the theme, as most mail apps show it.
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { asRole, inviteLink, invites, studioPublisher } from './team';

export const inviteSender = 'Unicorn Email <invites@unicornemail.com>';

export const inviteSubject = (from: string) => `${from} invited you to ${studioPublisher.name}`;

export function InviteEmail({ from = 'Maya Lindqvist' }: { from?: string }) {
	const invite = invites[0]!;
	return (
		<main className="min-h-svh bg-neutral-100 p-4 text-neutral-900 md:p-8">
			<div className="mx-auto grid max-w-xl gap-4">
				<dl className="grid grid-cols-[4rem_1fr] gap-x-2 gap-y-1 rounded-lg bg-white p-4 text-sm shadow-sm">
					<dt className="text-neutral-500">From</dt>
					<dd>{inviteSender}</dd>
					<dt className="text-neutral-500">To</dt>
					<dd>{invite.email}</dd>
					<dt className="text-neutral-500">Subject</dt>
					<dd className="font-medium">{inviteSubject(from)}</dd>
				</dl>
				<article className="grid justify-items-center gap-5 rounded-lg bg-white px-6 py-10 text-center shadow-sm">
					<PublisherAvatar publisher={studioPublisher} className="size-14" />
					<h1 className="text-xl font-semibold">Join {studioPublisher.name} on Unicorn Email</h1>
					<p className="max-w-sm text-sm leading-6 text-neutral-600">
						{from} invited you to their team. {asRole(invite.role)}
					</p>
					<a
						href="#join"
						className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white"
					>
						Join the team
					</a>
					<p className="max-w-sm text-xs leading-5 text-neutral-500">
						Or paste this into your browser:
						<br />
						<span className="break-all">{inviteLink(invite.role)}</span>
					</p>
					<hr className="w-full border-neutral-200" />
					<p className="max-w-sm text-xs leading-5 text-neutral-500">
						The invite lasts 14 days. If you weren’t expecting it, ignore this email: nothing
						happens unless you join. Sent by Unicorn Email for {studioPublisher.name}.
					</p>
				</article>
			</div>
		</main>
	);
}

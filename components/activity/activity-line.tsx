// One line of a brand's activity, as a plain sentence: who did what, and to what.
import type { FunctionReturnType } from 'convex/server';
import {
	BadgeCheckIcon,
	CalendarClockIcon,
	FilePenIcon,
	FlagIcon,
	SendIcon,
	ShieldCheckIcon,
	UsersIcon
} from 'lucide-react';
import Link from 'next/link';
import type { api } from '@/convex/_generated/api';
import { aRole } from '@/convex/lib/team';

export type ActivityEntry = FunctionReturnType<typeof api.activity.list>['lines'][number];

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dayAndTime = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit'
});

function Icon({ action, group }: Pick<ActivityEntry, 'action' | 'group'>) {
	const props = {
		'aria-hidden': true,
		className: 'mt-0.5 size-4 shrink-0 text-muted-foreground'
	} as const;
	if (action === 'send.published') return <SendIcon {...props} />;
	if (action === 'send.scheduled' || action === 'send.canceled') {
		return <CalendarClockIcon {...props} />;
	}
	if (action === 'publisher.verified') return <BadgeCheckIcon {...props} />;
	if (action.startsWith('case.')) return <FlagIcon {...props} />;
	if (group === 'team') return <UsersIcon {...props} />;
	if (group === 'decisions') return <ShieldCheckIcon {...props} />;
	return <FilePenIcon {...props} />;
}

function Strong({ children }: { children: React.ReactNode }) {
	return <span className="font-medium text-foreground">{children}</span>;
}

function sentence(entry: ActivityEntry) {
	const { action, role, delivered, due, reportId, you } = entry;
	const who = <Strong>{you ? 'You' : (entry.actor ?? 'Someone')}</Strong>;
	const us = <Strong>Unicorn Email</Strong>;
	const name = entry.target ?? 'a promotion';
	const target = reportId ? (
		<Link
			href={`/studio/report/${reportId}`}
			className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
		>
			{name}
		</Link>
	) : (
		<Strong>{name}</Strong>
	);
	const person = <Strong>{entry.target ?? 'someone'}</Strong>;
	const asRole = role ? ` as ${aRole(role)}` : '';
	const reached = delivered
		? ` to ${delivered.toLocaleString('en-US')} ${delivered === 1 ? 'follower' : 'followers'}`
		: '';

	switch (action) {
		case 'promotion.drafted':
			return entry.actor ? (
				<>
					{who} started {target}
				</>
			) : (
				<>A series drafted {target}</>
			);
		case 'send.submitted':
			return (
				<>
					{who} submitted {target} for review
				</>
			);
		case 'send.scheduled':
			return (
				<>
					{who} scheduled {target}
					{due ? ` for ${dayAndTime.format(due)}` : ''}
				</>
			);
		case 'send.published':
			return entry.actor ? (
				<>
					{who} sent {target}
					{reached}
				</>
			) : (
				<>
					{target} went out{reached}
				</>
			);
		case 'send.canceled':
			return <>The send of {target} was canceled</>;
		case 'promotion.updated':
			return (
				<>
					{who} updated {target} in followers’ inboxes
				</>
			);
		case 'invited':
			return (
				<>
					{who} invited {person}
					{asRole}
				</>
			);
		case 'invite.withdrawn':
			return (
				<>
					{who} withdrew the invite to {person}
				</>
			);
		case 'joined':
			return (
				<>
					{who} joined the team{asRole}
				</>
			);
		case 'declined':
			return <>{who} declined the invite</>;
		case 'role.changed':
			return (
				<>
					{who} made {person} {role ? aRole(role) : 'something else'}
				</>
			);
		case 'removed':
			return (
				<>
					{who} removed {person} from the team
				</>
			);
		case 'publisher.applied':
			return <>{who} applied for the brand</>;
		case 'publisher.approved':
			return <>{us} approved the brand</>;
		case 'publisher.declined':
			return <>{us} declined the brand</>;
		case 'publisher.suspended':
			return <>{us} suspended the brand</>;
		case 'publisher.reinstated':
			return <>{us} reinstated the brand</>;
		case 'publisher.verified':
			return <>{us} verified the brand</>;
		case 'publisher.unverified':
			return <>{us} removed the brand’s verification</>;
		case 'verification.declined':
			return <>{us} declined the request to be verified</>;
		case 'promotion.removed':
			return (
				<>
					{us} took down {target}
				</>
			);
		case 'promotion.restored':
			return (
				<>
					{us} restored {target}
				</>
			);
		case 'send.approved':
			return (
				<>
					{us} approved {target}
				</>
			);
		case 'send.rejected':
			return (
				<>
					{us} didn’t approve {target}
				</>
			);
		case 'send.reopened':
			return (
				<>
					{us} put {target} back in review
				</>
			);
		case 'update.approved':
			return (
				<>
					{us} approved the update to {target}
				</>
			);
		case 'update.rejected':
			return (
				<>
					{us} didn’t approve the update to {target}
				</>
			);
		case 'appeal.sent':
			return (
				<>
					{who} appealed {entry.target ? <>the takedown of {target}</> : 'the brand’s suspension'}
				</>
			);
		case 'appeal.upheld':
			return (
				<>
					{us} kept its decision{entry.target ? <> about {target}</> : null} after the appeal
				</>
			);
		case 'appeal.reversed':
			return (
				<>
					{us} reversed its decision{entry.target ? <> about {target}</> : null} after the appeal
				</>
			);
		case 'case.opened':
			return <>Readers reported {target}</>;
		case 'case.closed':
			return (
				<>
					{who} closed the reports about {target}
				</>
			);
		case 'case.escalated':
			return entry.actor ? (
				<>
					{who} sent the reports about {target} to {us}
				</>
			) : (
				<>
					The reports about {target} went to {us}
				</>
			);
		// Never sent: these only concern Unicorn Email's own queue.
		case 'promotion.kept':
		case 'promotion.reopened':
			return null;
	}
}

export function ActivityLine({ entry }: { entry: ActivityEntry }) {
	return (
		<li className="flex gap-3 p-3 text-sm">
			<Icon action={entry.action} group={entry.group} />
			<div className="min-w-0 flex-1 text-muted-foreground">
				<p className="wrap-anywhere">{sentence(entry)}</p>
				{entry.reason ? <p className="mt-0.5 wrap-anywhere">{entry.reason}</p> : null}
			</div>
			<time
				dateTime={new Date(entry.at).toISOString()}
				className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums"
			>
				{/* A brand is told the day of a report, not the time. */}
				{entry.action === 'case.opened' ? null : time.format(entry.at)}
			</time>
		</li>
	);
}

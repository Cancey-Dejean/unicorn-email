// Audit events as plain sentences, from the chosen design (09): who did what, why, and when.
// Read-only.
import type { FunctionReturnType } from 'convex/server';
import type { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';

export const auditVerbs = {
	'publisher.approved': 'approved',
	'publisher.suspended': 'suspended',
	'publisher.declined': 'declined',
	'publisher.reinstated': 'reinstated',
	'promotion.removed': 'took down',
	'promotion.restored': 'restored',
	'publisher.verified': 'verified',
	'publisher.unverified': 'removed the verification of',
	'send.approved': 'approved the send of',
	'send.rejected': 'rejected the send of',
	'send.reopened': 'reopened the send of',
	'update.approved': 'approved an update to',
	'update.rejected': 'rejected an update to',
	'promotion.kept': 'kept',
	'promotion.reopened': 'reopened',
	'verification.declined': 'declined the verification request of',
	'appeal.upheld': 'upheld, on appeal, the decision about',
	'appeal.reversed': 'reversed, on appeal, the decision about'
} as const;

type AuditLine = FunctionReturnType<typeof api.admin.auditLog>['page'][number];

export function AuditLines({ events }: { events: AuditLine[] }) {
	if (events.length === 0) return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
	return (
		<ul className="grid gap-3 text-sm">
			{events.map((event) => (
				<li key={event._id} className="flex gap-3">
					<div className="min-w-0 flex-1">
						<p>
							<span className="font-medium">{event.actor}</span> {auditVerbs[event.action]}{' '}
							{event.target}
						</p>
						{event.reason ? (
							<p className="text-muted-foreground">
								{event.reason}
								{event.note ? ` · ${event.note}` : ''}
							</p>
						) : null}
					</div>
					<time
						dateTime={new Date(event._creationTime).toISOString()}
						className="shrink-0 text-xs text-muted-foreground tabular-nums"
					>
						{formatReceived(event._creationTime)}
					</time>
				</li>
			))}
		</ul>
	);
}

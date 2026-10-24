// Audit events as plain sentences: who did what, why, and when. Read-only.
import type { AuditEvent } from '@/designs/mock/admin';
import { sentence } from './admin-state';

export function AuditLines({ events }: { events: AuditEvent[] }) {
	if (events.length === 0) return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
	return (
		<ul className="grid gap-3 text-sm">
			{events.map((event) => (
				<li key={event.id} className="flex gap-3">
					<div className="min-w-0 flex-1">
						<p>
							<span className="font-medium">{event.actor}</span> {sentence(event)}
						</p>
						{event.reason ? (
							<p className="text-muted-foreground">
								{event.reason}
								{event.note ? ` · ${event.note}` : ''}
							</p>
						) : null}
					</div>
					<time className="shrink-0 text-xs text-muted-foreground tabular-nums">
						{event.day === 'Today' ? event.time : event.day}
					</time>
				</li>
			))}
		</ul>
	);
}

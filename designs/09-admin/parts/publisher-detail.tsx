'use client';

// Everything about one publisher: status, the one action, what they have published, history.
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import type { AdminPublisher } from '@/designs/mock/admin';
import { formatCount } from '@/designs/mock/studio';
import { AdminBadge } from './admin-badge';
import type { AdminState } from './admin-state';
import { AuditLines } from './audit-lines';
import { SubjectAction } from './subject-action';

export function PublisherDetail({
	admin,
	publisher: item
}: {
	admin: AdminState;
	publisher: AdminPublisher;
}) {
	const promotions = admin.promotionsOf(item);
	return (
		<div className="grid gap-8">
			<header className="flex flex-wrap items-center gap-3">
				<PublisherAvatar publisher={item.publisher} className="size-12" />
				<div className="min-w-0 flex-1">
					<h2 className="truncate text-lg font-semibold">{item.publisher.name}</h2>
					<p className="text-sm text-muted-foreground">
						{item.publisher.category} · {formatCount(item.publisher.followers)} followers
					</p>
				</div>
				<SubjectAction
					admin={admin}
					subject={{ kind: 'publisher', publisher: item }}
					size="default"
				/>
			</header>

			<div className="grid gap-2 text-sm">
				<p className="flex flex-wrap items-center gap-2">
					<AdminBadge status={item.status} />
					<span className="text-muted-foreground">
						Since {item.since}
						{item.reason ? ` · ${item.reason}` : ''}
					</span>
				</p>
				<p>{item.publisher.description}</p>
			</div>

			<section className="grid gap-3">
				<h3 className="text-sm font-medium">Promotions</h3>
				{promotions.length === 0 ? (
					<p className="text-sm text-muted-foreground">Nothing published yet.</p>
				) : (
					<ul className="divide-y rounded-lg border text-sm">
						{promotions.map((promotion) => (
							<li key={promotion.id} className="flex items-center gap-3 p-3">
								<button
									type="button"
									className="min-w-0 flex-1 rounded-sm text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
									onClick={() => admin.view({ kind: 'promotion', promotion })}
								>
									<span className="block truncate font-medium underline-offset-4 hover:underline">
										{promotion.promotion.title}
									</span>
									<span className="block text-xs text-muted-foreground">
										{promotion.published}
										{promotion.reports ? ` · ${promotion.reports} reports` : ''}
										{promotion.status === 'removed' ? ' · Taken down' : ''}
									</span>
								</button>
								<SubjectAction admin={admin} subject={{ kind: 'promotion', promotion }} />
							</li>
						))}
					</ul>
				)}
			</section>

			<section className="grid gap-3">
				<h3 className="text-sm font-medium">History</h3>
				<AuditLines events={admin.eventsOf(item)} />
			</section>
		</div>
	);
}

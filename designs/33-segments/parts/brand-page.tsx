// The brand's page (design 12), where a follow starts: what each option's follow step sits on.
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { publisher } from './audience';

export function BrandPage({
	action,
	children
}: {
	action: React.ReactNode;
	children?: React.ReactNode;
}) {
	return (
		<InboxShell title="Brands">
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto grid w-full max-w-2xl gap-6 p-4 pb-32 lg:p-8 lg:pb-32">
					<div className="flex flex-wrap items-center gap-4">
						<PublisherAvatar publisher={publisher} className="size-14" />
						<div className="min-w-0 flex-1">
							<h1 className="text-xl font-semibold">{publisher.name}</h1>
							<p className="text-sm text-muted-foreground">
								{publisher.category} · {publisher.cadence}
							</p>
						</div>
						{action}
					</div>
					<p className="text-sm">{publisher.description}</p>
					{children}
				</div>
			</div>
		</InboxShell>
	);
}

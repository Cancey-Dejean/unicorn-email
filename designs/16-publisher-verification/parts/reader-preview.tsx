// The reader's side: an inbox row and the reader's header, with the publisher's name shown the
// way the option shows it. The promotion itself is unchanged by verification.
import { PromotionFrame } from '@/components/promotion-frame';
import { frameTitle, promotions } from '@/designs/mock/data';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { publisher } from './verification';

const promotion = promotions.autumnTable;

export function ReaderPreview({ name }: { name: React.ReactNode }) {
	return (
		<div className="mx-auto flex h-full max-w-3xl flex-col gap-4 p-4 md:p-6">
			<ul aria-label="Inbox" className="rounded-lg border">
				<li className="flex items-center gap-3 p-3">
					<PublisherAvatar publisher={publisher} className="size-8" />
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-1 text-sm font-medium">{name}</div>
						<p className="truncate text-sm text-muted-foreground">{promotion.title}</p>
					</div>
					<span className="text-xs text-muted-foreground">9:41 AM</span>
				</li>
			</ul>
			<article className="flex min-h-96 flex-1 flex-col overflow-hidden rounded-lg border">
				<header className="flex items-center gap-3 border-b p-3">
					<PublisherAvatar publisher={publisher} className="size-8" />
					<div className="min-w-0">
						<div className="flex items-center gap-1 text-sm font-medium">{name}</div>
						<p className="truncate text-xs text-muted-foreground">{promotion.title}</p>
					</div>
				</header>
				<div className="min-h-0 flex-1">
					<PromotionFrame promotion={promotion} title={frameTitle(promotion)} />
				</div>
			</article>
		</div>
	);
}

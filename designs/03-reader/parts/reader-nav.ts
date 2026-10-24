import { ArchiveIcon, ArchiveRestoreIcon, MailIcon, StarIcon, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useInbox } from '@/designs/02-inbox/parts/inbox-state';
import { frameTitle } from '@/designs/mock/data';
import { inboxHref } from './links';

export type ReaderAction = { label: string; icon: LucideIcon; active: boolean; run: () => void };

/** Local behaviour shared by the reader designs: which promotion is open, paging and actions. */
export function useReaderNav() {
	// Opened from the inbox with ?id= and ?folder=, so paging stays within the folder the reader
	// came from and Back returns to it.
	const params = useSearchParams();
	const inbox = useInbox({
		folder: params.get('folder'),
		openId: Number(params.get('id')) || undefined
	});

	const delivery = inbox.opened ?? inbox.items[0];
	const index = inbox.visible.findIndex((d) => d.id === delivery.id);
	const total = inbox.visible.length;

	const actions: ReaderAction[] = [
		{
			label: delivery.favorite ? 'Favorited' : 'Favorite',
			icon: StarIcon,
			active: delivery.favorite,
			run: () => inbox.toggle(delivery.id, 'favorite')
		},
		{
			label: delivery.archived ? 'Unarchive' : 'Archive',
			icon: delivery.archived ? ArchiveRestoreIcon : ArchiveIcon,
			active: false,
			run: () => inbox.toggle(delivery.id, 'archived')
		},
		{
			label: 'Mark unread',
			icon: MailIcon,
			active: false,
			run: () => inbox.toggle(delivery.id, 'unread')
		}
	];

	return {
		delivery,
		inboxHref: inboxHref(inbox.folder),
		frameTitle: frameTitle(delivery.promotion),
		index,
		total,
		hasPrevious: index > 0,
		hasNext: index >= 0 && index < total - 1,
		actions,
		step(offset: -1 | 1) {
			const target = inbox.visible[index + offset];
			if (target) inbox.open(target.id);
		}
	};
}

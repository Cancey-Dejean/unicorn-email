import { page } from '$app/state';
import ArchiveIcon from '@lucide/svelte/icons/archive';
import ArchiveRestoreIcon from '@lucide/svelte/icons/archive-restore';
import MailIcon from '@lucide/svelte/icons/mail';
import StarIcon from '@lucide/svelte/icons/star';
import { frameTitle } from '$designs/mock/data';
import { InboxState } from '$designs/02-inbox/parts/inbox-state.svelte';
import { inboxHref } from './links';

/** Local behaviour shared by the reader designs: which promotion is open, paging and actions. */
export class ReaderNav {
	// Opened from the inbox with ?id= and ?folder=, so paging stays within the folder the reader
	// came from and Back returns to it.
	inbox = new InboxState({
		folder: page.url.searchParams.get('folder'),
		openId: Number(page.url.searchParams.get('id')) || undefined
	});
	inboxHref = $derived(inboxHref(this.inbox.folder));

	delivery = $derived(this.inbox.opened ?? this.inbox.items[0]);
	frameTitle = $derived(frameTitle(this.delivery.promotion));
	index = $derived(this.inbox.visible.findIndex((d) => d.id === this.delivery.id));
	total = $derived(this.inbox.visible.length);
	hasPrevious = $derived(this.index > 0);
	hasNext = $derived(this.index >= 0 && this.index < this.total - 1);

	actions = $derived([
		{
			label: this.delivery.favorite ? 'Favorited' : 'Favorite',
			icon: StarIcon,
			active: this.delivery.favorite,
			run: () => this.inbox.toggle(this.delivery.id, 'favorite')
		},
		{
			label: this.delivery.archived ? 'Unarchive' : 'Archive',
			icon: this.delivery.archived ? ArchiveRestoreIcon : ArchiveIcon,
			active: false,
			run: () => this.inbox.toggle(this.delivery.id, 'archived')
		},
		{
			label: 'Mark unread',
			icon: MailIcon,
			active: false,
			run: () => this.inbox.toggle(this.delivery.id, 'unread')
		}
	]);

	step(offset: -1 | 1) {
		const target = this.inbox.visible[this.index + offset];
		if (target) this.inbox.open(target.id);
	}
}

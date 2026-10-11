import { page } from '$app/state';
import {
	admin,
	adminPromotions,
	adminPublishers,
	auditActions,
	auditEvents,
	type AdminPromotion,
	type AdminPublisher,
	type AuditAction,
	type AuditEvent
} from '$designs/mock/admin';

/** The two destructive actions. Each needs a confirmation with a reason. */
export type Destructive =
	| { kind: 'suspend'; publisher: AdminPublisher }
	| { kind: 'remove'; promotion: AdminPromotion };

export type Subject =
	| { kind: 'publisher'; publisher: AdminPublisher }
	| { kind: 'promotion'; promotion: AdminPromotion };

/** What happens, spelled out in the confirmation. Shared so every option says the same thing. */
export const consequences = {
	suspend: [
		'They can no longer publish, and anything scheduled is cancelled.',
		'Promotions already delivered stay in inboxes.',
		'Their followers are kept, and you can reinstate them later.'
	],
	remove: [
		'It disappears from every inbox straight away.',
		'Readers who open it see that it was removed.',
		'The record is kept, and you can restore it later.'
	]
};

export const sentence = (event: AuditEvent) => `${auditActions[event.action]} ${event.target}`;

/** Local behaviour shared by the admin designs. Every action writes an audit event. */
export class AdminState {
	publishers = $state(adminPublishers.map((p) => ({ ...p })));
	promotions = $state(adminPromotions.map((p) => ({ ...p })));
	events = $state([...auditEvents]);

	/** The destructive action waiting for a reason. `?confirm=suspend|remove` opens one directly. */
	confirming = $state<Destructive | null>(null);
	/** Publisher or promotion open in the details sheet. */
	viewing = $state<Subject | null>(null);

	waiting = $derived(this.publishers.filter((p) => p.status === 'pending'));

	constructor() {
		const confirm = page.url.searchParams.get('confirm');
		if (confirm === 'suspend') this.confirming = { kind: 'suspend', publisher: this.publishers[2] };
		if (confirm === 'remove') this.confirming = { kind: 'remove', promotion: this.promotions[2] };
	}

	promotionsOf = (publisher: AdminPublisher) =>
		this.promotions.filter((p) => p.promotion.publisher.slug === publisher.publisher.slug);
	eventsOf = (publisher: AdminPublisher) =>
		this.events.filter((e) => e.publisherSlug === publisher.publisher.slug);

	#log(action: AuditAction, target: string, publisherSlug: string, reason?: string, note?: string) {
		const id = this.events.length + 1;
		this.events.unshift({
			id,
			actor: admin.name,
			action,
			target,
			publisherSlug,
			reason,
			note,
			time: 'Just now',
			day: 'Today'
		});
	}

	approve(item: AdminPublisher) {
		item.status = 'approved';
		item.since = 'today';
		this.#log('approved', item.publisher.name, item.publisher.slug);
	}
	reinstate(item: AdminPublisher) {
		item.status = 'approved';
		item.since = 'today';
		item.reason = undefined;
		this.#log('reinstated', item.publisher.name, item.publisher.slug);
	}
	restore(item: AdminPromotion) {
		item.status = 'live';
		item.reason = undefined;
		this.#log('restored', item.promotion.title, item.promotion.publisher.slug);
	}

	/** Carries out the destructive action once a reason has been given. */
	confirm(reason: string, note: string) {
		const pending = this.confirming;
		if (!pending) return;
		if (pending.kind === 'suspend') {
			const item = pending.publisher;
			item.status = 'suspended';
			item.since = 'today';
			item.reason = reason;
			this.#log('suspended', item.publisher.name, item.publisher.slug, reason, note || undefined);
		} else {
			const item = pending.promotion;
			item.status = 'removed';
			item.reason = reason;
			this.#log(
				'removed',
				item.promotion.title,
				item.promotion.publisher.slug,
				reason,
				note || undefined
			);
		}
		this.confirming = null;
	}
}

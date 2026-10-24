import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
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
} from '@/designs/mock/admin';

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

// Publishers and promotions are kept by key, so a sheet or dialog always shows the latest copy.
type Key =
	| { kind: 'publisher' | 'suspend'; slug: string }
	| { kind: 'promotion' | 'remove'; id: string };

/** Local behaviour shared by the admin designs. Every action writes an audit event. */
export function useAdmin() {
	// ?confirm=suspend|remove opens a confirmation directly.
	const confirmParam = useSearchParams().get('confirm');
	const [publishers, setPublishers] = useState(() => adminPublishers.map((p) => ({ ...p })));
	const [promotions, setPromotions] = useState(() => adminPromotions.map((p) => ({ ...p })));
	const [events, setEvents] = useState(() => [...auditEvents]);
	const [confirmingKey, setConfirmingKey] = useState<Key | null>(() => {
		if (confirmParam === 'suspend')
			return { kind: 'suspend', slug: adminPublishers[2].publisher.slug };
		if (confirmParam === 'remove') return { kind: 'remove', id: adminPromotions[2].id };
		return null;
	});
	const [viewingKey, setViewingKey] = useState<Key | null>(null);

	const publisherBySlug = (slug: string) => publishers.find((p) => p.publisher.slug === slug);
	const promotionById = (id: string) => promotions.find((p) => p.id === id);

	const resolve = (key: Key | null) => {
		if (key === null) return null;
		if ('slug' in key) {
			const publisher = publisherBySlug(key.slug);
			return publisher ? { kind: key.kind, publisher } : null;
		}
		const promotion = promotionById(key.id);
		return promotion ? { kind: key.kind, promotion } : null;
	};

	/** The destructive action waiting for a reason. */
	const confirming = resolve(confirmingKey) as Destructive | null;
	/** Publisher or promotion open in the details sheet. */
	const viewing = resolve(viewingKey) as Subject | null;

	const log = (
		action: AuditAction,
		target: string,
		publisherSlug: string,
		reason?: string,
		note?: string
	) =>
		setEvents((current) => [
			{
				id: current.length + 1,
				actor: admin.name,
				action,
				target,
				publisherSlug,
				reason,
				note,
				time: 'Just now',
				day: 'Today'
			},
			...current
		]);

	const updatePublisher = (slug: string, change: Partial<AdminPublisher>) =>
		setPublishers((current) =>
			current.map((p) => (p.publisher.slug === slug ? { ...p, ...change } : p))
		);
	const updatePromotion = (id: string, change: Partial<AdminPromotion>) =>
		setPromotions((current) => current.map((p) => (p.id === id ? { ...p, ...change } : p)));

	return {
		publishers,
		promotions,
		events,
		confirming,
		viewing,
		waiting: publishers.filter((p) => p.status === 'pending'),
		/** Always the latest copy of a publisher, for views that hold on to one. */
		publisherBySlug,

		view: (subject: Subject | null) =>
			setViewingKey(
				subject === null
					? null
					: subject.kind === 'publisher'
						? { kind: 'publisher', slug: subject.publisher.publisher.slug }
						: { kind: 'promotion', id: subject.promotion.id }
			),
		askToConfirm: (pending: Destructive | null) =>
			setConfirmingKey(
				pending === null
					? null
					: pending.kind === 'suspend'
						? { kind: 'suspend', slug: pending.publisher.publisher.slug }
						: { kind: 'remove', id: pending.promotion.id }
			),

		promotionsOf: (publisher: AdminPublisher) =>
			promotions.filter((p) => p.promotion.publisher.slug === publisher.publisher.slug),
		eventsOf: (publisher: AdminPublisher) =>
			events.filter((e) => e.publisherSlug === publisher.publisher.slug),

		approve: (item: AdminPublisher) => {
			updatePublisher(item.publisher.slug, { status: 'approved', since: 'today' });
			log('approved', item.publisher.name, item.publisher.slug);
		},
		reinstate: (item: AdminPublisher) => {
			updatePublisher(item.publisher.slug, {
				status: 'approved',
				since: 'today',
				reason: undefined
			});
			log('reinstated', item.publisher.name, item.publisher.slug);
		},
		restore: (item: AdminPromotion) => {
			updatePromotion(item.id, { status: 'live', reason: undefined });
			log('restored', item.promotion.title, item.promotion.publisher.slug);
		},

		/** Carries out the destructive action once a reason has been given. */
		confirm: (reason: string, note: string) => {
			if (!confirming) return;
			if (confirming.kind === 'suspend') {
				const item = confirming.publisher;
				updatePublisher(item.publisher.slug, { status: 'suspended', since: 'today', reason });
				log('suspended', item.publisher.name, item.publisher.slug, reason, note || undefined);
			} else {
				const item = confirming.promotion;
				updatePromotion(item.id, { status: 'removed', reason });
				log(
					'removed',
					item.promotion.title,
					item.promotion.publisher.slug,
					reason,
					note || undefined
				);
			}
			setConfirmingKey(null);
		}
	};
}

export type AdminState = ReturnType<typeof useAdmin>;

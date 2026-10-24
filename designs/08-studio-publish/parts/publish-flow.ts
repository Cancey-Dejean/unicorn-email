import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { promotions } from '@/designs/mock/data';
import { formatCount, studioPublisher, type PublicationStatus } from '@/designs/mock/studio';

export const stages = [
	{ value: 'setup', label: 'Setting up' },
	{ value: 'confirm', label: 'Confirming' },
	{ value: 'scheduled', label: 'Scheduled' },
	{ value: 'publishing', label: 'Publishing' },
	{ value: 'published', label: 'Published' },
	{ value: 'paused', label: 'Paused' },
	{ value: 'failed', label: 'Failed' }
] as const;
export type Stage = (typeof stages)[number]['value'];
export const isStage = (value: unknown): value is Stage => stages.some((s) => s.value === value);

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

/** Followers eligible right now. Publishers only ever see this as a total. */
const audience = studioPublisher.followers;
const deliveredAt: Partial<Record<Stage, number>> = {
	publishing: 11250,
	published: audience,
	paused: 6100,
	failed: 0
};

/** Local behaviour shared by the publish-flow designs. */
export function usePublishFlow() {
	// ?stage=<value> opens the flow at that point, so each state can be linked to.
	const initial = useSearchParams().get('stage');
	const [stage, setStage] = useState<Stage>(isStage(initial) ? initial : 'setup');
	const [when, setWhen] = useState<'now' | 'later'>('now');
	const [date, setDate] = useState('2026-10-14');
	const [time, setTime] = useState('09:30');
	const [testSent, setTestSent] = useState(false);

	const at = Date.parse(`${date}T${time}`);
	const whenLabel =
		when === 'now'
			? 'now'
			: Number.isNaN(at)
				? 'a date you still need to choose'
				: `${dateFormat.format(at)} at ${timeFormat.format(at)}`;

	/** Past setup and confirmation: the promotion has a publication status. */
	const status: Exclude<PublicationStatus, 'draft'> | null =
		stage === 'setup' || stage === 'confirm' ? null : stage;

	return {
		publisher: studioPublisher,
		promotion: promotions.autumnTable,
		title: promotions.autumnTable.title,
		audience,
		audienceLabel: formatCount(audience),
		stage,
		setStage,
		when,
		setWhen,
		date,
		setDate,
		time,
		setTime,
		testSent,
		whenLabel,
		status,
		delivered: deliveredAt[stage] ?? null,
		review: () => setStage('confirm'),
		back: () => setStage('setup'),
		/** The irreversible step. */
		publish: () => setStage(when === 'now' ? 'publishing' : 'scheduled'),
		sendTest: () => setTestSent(true)
	};
}

export type PublishFlow = ReturnType<typeof usePublishFlow>;

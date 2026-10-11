import { page } from '$app/state';
import { promotions } from '$designs/mock/data';
import { formatCount, studioPublisher, type PublicationStatus } from '$designs/mock/studio';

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

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

/** Local behaviour shared by the publish-flow designs. */
export class PublishFlow {
	publisher = studioPublisher;
	promotion = promotions.autumnTable;
	title = promotions.autumnTable.title;

	/** Followers eligible right now. Publishers only ever see this as a total. */
	audience = studioPublisher.followers;

	// ?stage=<value> opens the flow at that point, so each state can be linked to.
	stage = $state<Stage>(
		stages.find((s) => s.value === page.url.searchParams.get('stage'))?.value ?? 'setup'
	);
	when = $state<'now' | 'later'>('now');
	date = $state('2026-10-14');
	time = $state('09:30');
	testSent = $state(false);

	whenLabel = $derived.by(() => {
		if (this.when === 'now') return 'now';
		const at = Date.parse(`${this.date}T${this.time}`);
		return Number.isNaN(at)
			? 'a date you still need to choose'
			: `${dateFormat.format(at)} at ${timeFormat.format(at)}`;
	});
	audienceLabel = formatCount(this.audience);

	/** Past setup and confirmation: the promotion has a publication status. */
	status = $derived<Exclude<PublicationStatus, 'draft'> | null>(
		this.stage === 'setup' || this.stage === 'confirm' ? null : this.stage
	);
	delivered = $derived(
		{ publishing: 11250, published: this.audience, paused: 6100, failed: 0 }[
			this.stage as string
		] ?? null
	);

	review() {
		this.stage = 'confirm';
	}
	back() {
		this.stage = 'setup';
	}
	/** The irreversible step. */
	publish() {
		this.stage = this.when === 'now' ? 'publishing' : 'scheduled';
	}
	sendTest() {
		this.testSent = true;
	}
}

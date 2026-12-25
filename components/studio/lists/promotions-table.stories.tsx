import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Id } from '@/convex/_generated/dataModel';
import type { StudioPromotion } from '@/lib/studio';
import { FakeConvex } from '../../../.storybook/fake-convex';
import { PromotionsList } from './promotions-table';

const row = (
	title: string,
	at: string,
	changed: Partial<StudioPromotion> = {}
): StudioPromotion => ({
	_id: title as Id<'promotions'>,
	title,
	status: 'published',
	removedReason: undefined,
	draftId: `draft of ${title}` as Id<'templates'>,
	preview: undefined,
	updatedAt: Date.parse(at),
	updated: false,
	changes: undefined,
	delivered: 12480,
	testing: false,
	visibility: 'subscribers',
	...changed
});

/** Published promotions before and after they are changed (design 37). */
const promotions = [
	row('Autumn table collection', '2026-10-10T09:00:00', { changes: 'unsent' }),
	row('Early access to the walnut range', '2026-10-09T09:00:00', { changes: 'review' }),
	row('Care guide', '2026-10-08T09:00:00', { changes: 'rejected' }),
	row('Linen, back in stock', '2026-10-07T09:00:00', { updated: true }),
	row('Winter workshop', '2026-10-06T09:00:00'),
	row('Spring ideas', '2026-10-05T09:00:00', { status: 'draft', delivered: 0 }),
	row('Gift countdown', '2026-10-04T09:00:00', {
		status: 'draft',
		delivered: 0,
		preview: { html: '<h1>Gift countdown</h1><unicorn-slot></unicorn-slot>', css: '' }
	})
];

/** What Preview loads: the interactive version from the frames server, when it is running. */
const link = { url: 'http://localhost:41874/p/story', expires: 0 };

const meta = {
	title: 'Studio/Promotions',
	component: PromotionsList,
	decorators: [
		(Story) => (
			<FakeConvex
				signedIn
				answers={{
					'studio:publishers': [
						{ _id: 'publisher', name: 'Alder & Oak', slug: 'alder-oak', status: 'approved' }
					],
					'studio:promotions': promotions,
					'studio:published': { title: 'Promotion', html: '<h1>Static version</h1>', css: '' },
					'studio:interactiveLink': link,
					'templates:interactivePreviewLink': { ...link, version: 'story' }
				}}
			>
				<Story />
			</FakeConvex>
		)
	]
} satisfies Meta<typeof PromotionsList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithUpdates: Story = {};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Id } from '@/convex/_generated/dataModel';
import { CampaignStatus, type Campaign } from './publish-flow';

const startedAt = Date.parse('2026-10-25T10:12:00');
const campaign: Campaign = {
	_id: 'campaign' as Id<'campaigns'>,
	status: 'publishing',
	audience: 12480,
	delivered: 5200,
	topics: undefined,
	test: undefined,
	revisionNumber: 1,
	draftChanged: false,
	startedAt,
	scheduledFor: undefined,
	finishedAt: undefined,
	rejectedReason: undefined,
	updatedAt: undefined,
	updateHeld: false,
	updateRejected: undefined
};

const meta = {
	title: 'Studio/CampaignStatus',
	component: CampaignStatus,
	args: {
		campaign,
		reportHref: '/studio/report/promotion',
		actions: {
			publishChanges: () => {},
			reschedule: () => {},
			tryAgain: async () => {},
			pause: async () => {},
			resume: async () => {},
			cancel: async () => {},
			preview: () => {}
		}
	},
	decorators: [
		(Story) => (
			<div className="w-96 rounded-lg border p-4">
				<Story />
			</div>
		)
	]
} satisfies Meta<typeof CampaignStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Publishing: Story = {};

export const Published: Story = {
	args: {
		campaign: { ...campaign, status: 'published', delivered: 12480, finishedAt: startedAt + 9e5 }
	}
};

export const PublishedByTopic: Story = {
	args: {
		campaign: {
			...campaign,
			status: 'published',
			topics: ['Dining', 'Storage'],
			delivered: 12480,
			finishedAt: startedAt + 9e5
		}
	}
};

export const PublishedThenUpdated: Story = {
	args: {
		campaign: {
			...campaign,
			status: 'published',
			delivered: 12480,
			updatedAt: startedAt + 1728e5,
			finishedAt: startedAt + 9e5
		}
	}
};

export const Failed: Story = {
	args: { campaign: { ...campaign, status: 'failed', delivered: 6100 } }
};

export const FailedBeforeAnyDelivery: Story = {
	args: { campaign: { ...campaign, status: 'failed', delivered: 0 } }
};

export const Scheduled: Story = {
	args: {
		campaign: { ...campaign, status: 'scheduled', delivered: 0, scheduledFor: startedAt + 864e5 }
	}
};

export const Paused: Story = {
	args: { campaign: { ...campaign, status: 'paused', delivered: 6100 } }
};

export const WaitingForReview: Story = {
	args: { campaign: { ...campaign, status: 'review', delivered: 0 } }
};

export const Rejected: Story = {
	args: {
		campaign: {
			...campaign,
			status: 'rejected',
			delivered: 0,
			rejectedReason: 'Spam or misleading'
		}
	}
};

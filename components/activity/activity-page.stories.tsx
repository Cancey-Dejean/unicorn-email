import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FakeConvex } from '@/.storybook/fake-convex';
import { ActivityPage } from './activity-page';

// A brand's Activity page: a busy brand, and one where nothing has happened.

const at = (day: number, hour: number) => Date.UTC(2026, 9, day, hour);
const base = { you: false, group: 'promotions' };
const lines = [
	{ ...base, action: 'send.published', target: 'Autumn sale', reportId: 'p1', delivered: 453 },
	{ ...base, action: 'send.scheduled', actor: 'Sam Okafor', you: true, target: 'Autumn sale' },
	{
		...base,
		group: 'decisions',
		action: 'send.rejected',
		target: 'Free chairs for everyone who opens this promotion today',
		reason: 'The offer isn’t on your website.'
	},
	{ ...base, action: 'promotion.drafted', actor: 'Jordan Lee', target: 'Autumn sale' },
	{ ...base, action: 'promotion.drafted', target: 'Workshop notes, issue 3' },
	{
		...base,
		group: 'team',
		action: 'invited',
		actor: 'Sam Okafor',
		you: true,
		target: 'maximiliana.featherstonehaugh-cholmondeley@workshop.example.com',
		role: 'publisher_admin'
	},
	{ ...base, group: 'team', action: 'joined', actor: 'Jordan Lee', role: 'designer' },
	{ ...base, group: 'decisions', action: 'publisher.verified' }
].map((entry, i) => ({ ...entry, key: String(i), at: at(24 - Math.floor(i / 3), 18 - i) }));

function Page({ empty }: { empty: boolean }) {
	return (
		<FakeConvex
			signedIn
			answers={{
				'studio:publishers': [{ _id: 'alder-oak', name: 'Alder & Oak', slug: 'alder-oak' }],
				'activity:list': { lines: empty ? [] : lines, more: !empty }
			}}
		>
			<ActivityPage />
		</FakeConvex>
	);
}

const meta = { title: 'Studio/Activity', component: Page } satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Busy: Story = { args: { empty: false } };
export const Nothing: Story = { args: { empty: true } };

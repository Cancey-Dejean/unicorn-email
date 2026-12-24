import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ConvexError } from 'convex/values';
import { FakeConvex } from '@/.storybook/fake-convex';
import type { Id } from '@/convex/_generated/dataModel';
import type { PlanLimit } from '@/convex/lib/plans';
import { PublishPanel } from '../publish-panel';
import type { TemplateEditor } from '../use-template-editor';
import { PlanView, type Usage } from './plan-view';

// Plans (issue 78, design 36 option 1): the studio page, and a send its limits stop.

const january = Date.UTC(2027, 0, 1);
const february = Date.UTC(2027, 1, 1);
const studio: Usage = {
	plan: 'studio',
	next: null,
	followers: 18_400,
	sends: 10,
	members: 4,
	invites: 1,
	scheduled: 2,
	resetsAt: february,
	youOwn: true,
	ownerName: 'Maya Lindqvist'
};

const page = (usage: Partial<Usage>): Story => ({
	render: () => (
		<PlanView
			usage={{ ...studio, ...usage }}
			onMoveDown={async () => 'That plan has become too small for what you have now.'}
			onStay={async () => null}
		/>
	)
});

const meta = { title: 'Plan' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Owner: Story = page({});
export const NotTheOwner: Story = page({ youOwn: false });
export const CanMoveDown: Story = page({ plan: 'brand' });
export const MovingDown: Story = page({ plan: 'brand', next: { plan: 'studio', at: february } });
/** Nothing chosen yet, and more of everything than it holds, as when plans are switched on. */
export const OverStarter: Story = page({
	plan: 'starter',
	followers: 1240,
	sends: 6,
	members: 2,
	invites: 0
});

const editor = {
	draft: { html: '<h1>Oak</h1>', css: 'h1{color:#432}' },
	version: 1,
	status: { kind: 'saved' }
} as unknown as TemplateEditor;

/** The Publish panel, with the server refusing for `limit`. */
const stopped = (limit: PlanLimit, series?: object): Story => ({
	render: () => (
		<FakeConvex
			answers={{
				'topics:list': { followers: limit.used, chose: null, topics: [] },
				'assets:list': [],
				'campaigns:publish': new ConvexError(limit),
				'campaigns:forDraft': {
					publisher: 'Alder & Oak',
					followers: 18_400,
					subject: 'The autumn table',
					preheader: '',
					visibility: 'subscribers',
					promotionId: 'promotion',
					latest: null,
					planLimit: limit,
					series
				}
			}}
		>
			<div className="flex justify-end p-4">
				<PublishPanel
					editor={editor}
					tailwind={{ css: '', compiled: null, problems: [] }}
					templateId={'template' as Id<'templates'>}
					publisherId={'alder-oak' as Id<'publishers'>}
					onGoTo={() => {}}
					onShowStatic={() => {}}
				/>
			</div>
		</FakeConvex>
	)
});
const outOfSends: PlanLimit = {
	code: 'PLAN_LIMIT',
	kind: 'sends',
	plan: 'studio',
	limit: 12,
	used: 12,
	month: january
};

export const OutOfSends: Story = stopped(outOfSends);
export const OutOfSendsForASeries: Story = stopped(outOfSends, {
	_id: 'bench',
	name: 'From the bench',
	at: new Date(2027, 0, 14, 9).getTime(),
	timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
	paused: false,
	first: false
});
export const TooManyFollowers: Story = stopped({
	code: 'PLAN_LIMIT',
	kind: 'followers',
	plan: 'studio',
	limit: 25_000,
	used: 26_120
});
export const PastTheLargest: Story = stopped({
	code: 'PLAN_LIMIT',
	kind: 'followers',
	plan: 'brand',
	limit: 100_000,
	used: 104_300
});

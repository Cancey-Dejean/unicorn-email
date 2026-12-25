import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Id } from '@/convex/_generated/dataModel';
import type { InteractiveDraft } from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { FakeConvex } from '../../.storybook/fake-convex';
import { PublishStatusLine, type Campaign } from './publish-flow';
import { PublishPanel } from './publish-panel';
import type { TemplateEditor } from './use-template-editor';

const slot = '<unicorn-slot></unicorn-slot>';
const placed = (name: string) => ({ name, version: '1.0.0', props: studioDocs[name]!.starter() });
const interactive: InteractiveDraft = {
	manifest: [placed('countdown'), placed('tabs'), placed('accordion')],
	fallbackHtml: '<h1>Winter workshop</h1>\n<p>Open this in the app to see the full version.</p>'
};

const sent: Campaign = {
	_id: 'campaign' as Id<'campaigns'>,
	status: 'published',
	audience: 12480,
	delivered: 12480,
	topics: undefined,
	test: undefined,
	revisionNumber: 1,
	draftChanged: true,
	startedAt: Date.parse('2026-10-10T09:00:00'),
	scheduledFor: undefined,
	finishedAt: Date.parse('2026-10-10T09:04:00'),
	rejectedReason: undefined,
	updatedAt: undefined,
	updateHeld: false,
	updateRejected: undefined
};

/** The panel for a promotion that has gone out (design 37). */
const afterSending = (row: Partial<Campaign>): Story => ({
	args: { editor: editorOf('<h1>Winter workshop</h1>') },
	parameters: { sent: { ...sent, ...row } }
});

/** What the panel reads of the editor. */
const editorOf = (html: string, draft?: InteractiveDraft) =>
	({
		draft: { html, css: '', interactive: draft },
		template: { interactiveAvailable: true },
		status: { kind: 'saved' },
		version: 1
	}) as unknown as TemplateEditor;

const meta = {
	title: 'Studio/PublishPanel',
	component: PublishPanel,
	args: {
		editor: editorOf(`${slot}\n${slot}\n<h1>Winter workshop</h1>\n${slot}`, interactive),
		tailwind: { css: '', compiled: '', problems: [] },
		templateId: 'template' as Id<'templates'>,
		publisherId: 'publisher' as Id<'publishers'>,
		onGoTo: () => {},
		onShowStatic: () => {}
	},
	decorators: [
		(Story, { parameters }) => (
			<FakeConvex
				signedIn
				answers={{
					'assets:list': [],
					'topics:list': { topics: [] },
					'campaigns:forDraft': {
						subject: 'Interactive test',
						preheader: '',
						followers: 3,
						visibility: 'subscribers',
						publisher: 'Alder & Oak',
						latest: parameters.sent ?? null,
						sent: parameters.sent ?? null,
						promotionId: 'promotion'
					}
				}}
			>
				<div className="flex justify-end p-2">
					<Story />
				</div>
				<PublishStatusLine templateId={'template' as Id<'templates'>} />
			</FakeConvex>
		)
	]
} satisfies Meta<typeof PublishPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {};
/** Problems in all three rows, one with a long link in it. */
export const InteractiveWithProblems: Story = {
	args: {
		editor: editorOf(
			`${slot}\n<img src="https://example.com/${'winter-workshop-'.repeat(12)}.png" onclick="a()">\n<script>a()</script>`,
			{ ...interactive, fallbackHtml: '' }
		)
	}
};
export const Static: Story = { args: { editor: editorOf('<h1>Winter workshop</h1>') } };

export const ChangedSinceSending: Story = afterSending({});
export const ChangedWithProblems: Story = {
	...afterSending({}),
	args: { editor: editorOf('<h1>Winter workshop</h1><script>a()</script>') }
};
export const UpdateNotApproved: Story = afterSending({ updateRejected: 'Spam or misleading' });
export const UpdateInReview: Story = afterSending({ updateHeld: true });
export const Updated: Story = afterSending({
	draftChanged: false,
	updatedAt: Date.parse('2026-10-12T14:20:00')
});

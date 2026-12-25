import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { InteractiveDraft } from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { FakeConvex } from '../../.storybook/fake-convex';
import { TemplateEditorScreen } from './template-editor';

const slot = '<unicorn-slot></unicorn-slot>';
const placed = (name: string) => ({ name, version: '1.0.0', props: studioDocs[name]!.starter() });
const interactive: InteractiveDraft = {
	manifest: [placed('countdown'), placed('tabs'), placed('accordion')],
	fallbackHtml: '<h1>Winter workshop</h1>\n<p>Open this in the app to see the full version.</p>'
};
const sent = {
	_id: 'campaign',
	status: 'published',
	audience: 3,
	delivered: 3,
	revisionNumber: 1,
	draftChanged: false,
	startedAt: Date.parse('2026-10-10T09:00:00'),
	finishedAt: Date.parse('2026-10-10T09:04:00'),
	updatedAt: Date.parse('2026-10-12T09:10:00'),
	updateHeld: false
};

/** The editor over a draft of its own; saves are only logged, so an edit stays "Saving…". */
const meta = {
	title: 'Studio/Editor',
	component: TemplateEditorScreen,
	args: { templateId: 'template' },
	parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
	decorators: [
		(Story, { parameters }) => (
			<FakeConvex
				signedIn
				answers={{
					'templates:get': {
						_id: 'template',
						publisherId: 'publisher',
						name: 'Interactive test',
						promotionId: 'promotion',
						html: `${slot}\n${slot}\n<h1>Winter Wonderland</h1>\n<p>Everything you need to know.</p>\n${slot}\n`,
						css: '',
						interactive,
						interactiveAvailable: true,
						version: 1,
						updatedAt: Date.parse('2026-10-12T09:10:00'),
						...parameters.template
					},
					'templates:preparePreview': { ok: true },
					'templates:interactivePreviewLink': { reason: 'not-set-up' },
					'assets:list': parameters.assets ?? [],
					'assets:promotions': [
						{ _id: 'promotion', title: 'Interactive test', draftId: 'template', where: 'current' },
						{ _id: 'two', title: 'Interactive Test 2', draftId: 'draft-two', where: 'draft' },
						{
							_id: 'three',
							title: 'Autumn table settings, with a title too long for one line',
							draftId: 'draft-three',
							where: 'earlier'
						}
					],
					'snippets:list': [],
					'topics:list': { topics: [] },
					'campaigns:forDraft': {
						subject: 'Interactive test',
						preheader: '',
						followers: 3,
						visibility: 'subscribers',
						publisher: 'Alder & Oak',
						latest: sent,
						sent,
						promotionId: 'promotion'
					}
				}}
			>
				<Story />
			</FakeConvex>
		)
	]
} satisfies Meta<typeof TemplateEditorScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

const html = '<h1>Winter Wonderland</h1>\n<p>Everything you need to know.</p>\n';

export const Interactive: Story = {};
export const Static: Story = { parameters: { template: { html, interactive: undefined } } };
/** Enough images to scroll in the Images panel. */
export const ManyImages: Story = {
	parameters: {
		assets: Array.from({ length: 24 }, (_, i) => ({
			_id: `asset${i}`,
			name: `photo-${i + 1}.png`,
			contentType: 'image/png',
			size: 48_000 + i * 1000,
			url: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=',
			published: false,
			usedIn: 0,
			inPromotion: i % 3 === 0
		}))
	}
};
/** With the `interactivePromotions` flag off there's no components' sidebar. */
export const FlagOff: Story = {
	parameters: { template: { html, interactive: undefined, interactiveAvailable: false } }
};

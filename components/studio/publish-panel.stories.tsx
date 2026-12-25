import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { Id } from '@/convex/_generated/dataModel';
import type { InteractiveDraft } from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { FakeConvex } from '../../.storybook/fake-convex';
import { PublishPanel } from './publish-panel';
import type { TemplateEditor } from './use-template-editor';

const slot = '<unicorn-slot></unicorn-slot>';
const placed = (name: string) => ({ name, version: '1.0.0', props: studioDocs[name]!.starter() });
const interactive: InteractiveDraft = {
	manifest: [placed('countdown'), placed('tabs'), placed('accordion')],
	fallbackHtml: '<h1>Winter workshop</h1>\n<p>Open this in the app to see the full version.</p>'
};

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
		(Story) => (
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
						latest: null
					}
				}}
			>
				<div className="flex justify-end p-2">
					<Story />
				</div>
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

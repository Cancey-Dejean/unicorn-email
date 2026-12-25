import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { registry } from '@/lib/interactive/registry';
import {
	findProblems,
	moveItem,
	removeSlot,
	slotMarkup,
	type InteractiveDraft
} from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { assetOrigin } from '@/lib/studio';
import { ComponentsPanel } from './components-panel';

const html = `<h1>The Winter Collection</h1>\n${slotMarkup}\n<p>Built in Vermont.</p>\n${slotMarkup}\n`;
const start: InteractiveDraft = {
	manifest: [
		{
			name: 'countdown',
			version: '1.0.0',
			props: { endsAt: '2026-12-31T23:59:00-05:00', label: 'Sale ends in', endedText: 'Ended.' }
		},
		{
			name: 'accordion',
			version: '1.0.0',
			props: {
				label: 'Before you order',
				items: [
					{ title: 'How long does it take?', body: 'Six to eight weeks.' },
					{ title: '', body: 'Free over $800.' }
				]
			}
		}
	],
	fallbackHtml: ''
};

/** The panel over a draft held here, as the editor holds it. */
function Harness({ initial }: { initial: InteractiveDraft | undefined }) {
	const [source, setSource] = useState({ html, interactive: initial });
	const [selected, setSelected] = useState<number | null>(null);
	const interactive = source.interactive;
	const problems = interactive
		? findProblems({ html: source.html, interactive, assets: { origin: assetOrigin } }, registry)
		: [];
	return (
		<div className="ms-auto flex h-[720px] w-80 border-s bg-sidebar">
			<ComponentsPanel
				interactive={interactive}
				problems={problems}
				selected={selected}
				onSelect={setSelected}
				onInsert={(entry) => {
					const manifest = interactive?.manifest ?? [];
					setSource({
						html: `${source.html}${slotMarkup}\n`,
						interactive: {
							manifest: [
								...manifest,
								{
									name: entry.name,
									version: entry.version,
									props: studioDocs[entry.name]!.starter()
								}
							],
							fallbackHtml: interactive?.fallbackHtml ?? ''
						}
					});
					setSelected(manifest.length);
				}}
				onRemove={(index) => {
					setSource({
						html: removeSlot(source.html, index),
						interactive: interactive && {
							...interactive,
							manifest: interactive.manifest.filter((_, n) => n !== index)
						}
					});
					setSelected(null);
				}}
				onMove={(from, to) =>
					setSource({
						...source,
						interactive: interactive && {
							...interactive,
							manifest: moveItem(interactive.manifest, from, to)
						}
					})
				}
				onChangeProps={(index, props) =>
					setSource({
						...source,
						interactive: interactive && {
							...interactive,
							manifest: interactive.manifest.map((item, n) =>
								n === index ? { ...item, props } : item
							)
						}
					})
				}
				onGo={() => {}}
				onMakeStatic={() => setSource({ html: source.html, interactive: undefined })}
			/>
		</div>
	);
}

const meta = {
	title: 'Studio/ComponentsPanel',
	component: Harness,
	parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof Harness>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Interactive: Story = { args: { initial: start } };
/** Three, to drag into another order. */
export const Several: Story = {
	args: {
		initial: {
			...start,
			manifest: [
				...start.manifest,
				{ name: 'tabs', version: '1.0.0', props: studioDocs.tabs!.starter() }
			]
		}
	}
};
/** A card's image on another site, which readers' frames won't load. */
export const OutsideImage: Story = {
	args: {
		initial: {
			manifest: [
				{
					name: 'carousel',
					version: '1.0.0',
					props: {
						label: 'The collection',
						slides: [
							{ image: 'https://placehold.co/600x400', alt: 'Hello 1', title: 'First card' },
							{
								image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
								alt: 'Hello 2',
								title: 'Second card'
							}
						]
					}
				}
			],
			fallbackHtml: '<p>Static</p>'
		}
	}
};
export const Static: Story = { args: { initial: undefined } };

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { sources } from '@/designs/mock/promotions/sources.generated';
import { PromotionFrame } from './promotion-frame';

const meta = {
	title: 'Composite/PromotionFrame',
	component: PromotionFrame,
	args: {
		promotion: sources['autumn-table'],
		title: 'Promotion from Alder & Oak: The Autumn Table'
	},
	// The frame fills its container, so the story gives it a height.
	decorators: [
		(Story) => (
			<div className="h-[640px]">
				<Story />
			</div>
		)
	]
} satisfies Meta<typeof PromotionFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Every sample promotion, at the reading pane's width. */
export const AllSamples: Story = {
	render: (args) => (
		<div className="grid gap-6 p-6">
			{Object.entries(sources).map(([slug, promotion]) => (
				<div key={slug} className="h-[480px] max-w-xl overflow-hidden rounded-lg border">
					<PromotionFrame {...args} promotion={promotion} title={`Sample promotion: ${slug}`} />
				</div>
			))}
		</div>
	),
	decorators: []
};

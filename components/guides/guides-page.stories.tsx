import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { GuidesPage } from './guides-page';

const meta = {
	title: 'Guides/Page',
	component: GuidesPage
} satisfies Meta<typeof GuidesPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InABrand: Story = { args: { canOpen: true } };

/** No links to studio pages, which wouldn't open. */
export const NotInABrand: Story = { args: { canOpen: false } };

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { DashboardCharts } from './dashboard-charts';

const byMonth = (...counts: number[]) =>
	counts.map((count, i) => ({
		month: `2026-${String(12 - counts.length + 1 + i).padStart(2, '0')}`,
		count
	}));

const meta = {
	title: 'Studio/Dashboard charts',
	component: DashboardCharts,
	decorators: [
		(Story) => (
			<div className="mx-auto max-w-4xl p-4 lg:p-8">
				<Story />
			</div>
		)
	]
} satisfies Meta<typeof DashboardCharts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Growing: Story = {
	args: {
		followers: 12480,
		followersByMonth: byMonth(8210, 9032, 9875, 10940, 11702, 12480),
		publishedByMonth: byMonth(4, 6, 0, 1, 24, 3)
	}
};

/** A jump after months of almost nobody. */
export const Jump: Story = {
	args: {
		followers: 453,
		followersByMonth: byMonth(0, 0, 0, 2, 3, 453),
		publishedByMonth: byMonth(0, 0, 0, 2, 1, 5)
	}
};

export const NewBrand: Story = {
	args: {
		followers: 0,
		followersByMonth: byMonth(0, 0, 0, 0, 0, 0),
		publishedByMonth: byMonth(0, 0, 0, 0, 0, 0)
	}
};

/** A large publisher whose earlier totals aren't known. */
export const FirstMonth: Story = {
	args: {
		followers: 104200,
		followersByMonth: byMonth(104200),
		publishedByMonth: byMonth(2, 3, 2, 4, 3, 1)
	}
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '@/components/ui/button';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SiteHeader } from './site-header';

const meta = {
	title: 'Composite/SiteHeader',
	component: SiteHeader,
	args: { title: 'Inbox' },
	// Its sidebar toggle reads the sidebar context, as it does inside the app shell.
	decorators: [
		(Story) => (
			<SidebarProvider
				className="min-h-0 flex-col"
				style={{ '--header-height': 'calc(var(--spacing) * 12)' } as React.CSSProperties}
			>
				<Story />
			</SidebarProvider>
		)
	]
} satisfies Meta<typeof SiteHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {};

export const WithActions: Story = {
	args: {
		title: 'Promotions',
		children: (
			<>
				<Button variant="outline" size="sm">
					Filter
				</Button>
				<Button size="sm">New promotion</Button>
			</>
		)
	}
};

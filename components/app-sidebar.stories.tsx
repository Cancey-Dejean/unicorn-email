import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { InboxIcon, LayoutDashboardIcon, StoreIcon } from 'lucide-react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from './app-sidebar';
import { NavUser } from './nav-user';

const meta = {
	title: 'Composite/AppSidebar',
	component: AppSidebar,
	args: { variant: 'inset' },
	// Open by default, so the labels and lists show; the app starts it collapsed to icons.
	decorators: [
		(Story, { parameters }) => (
			<SidebarProvider
				defaultOpen={parameters.sidebarOpen ?? true}
				className="h-svh"
				style={{ '--sidebar-width': 'calc(var(--spacing) * 72)' } as React.CSSProperties}
			>
				<Story />
				<SidebarInset />
			</SidebarProvider>
		)
	]
} satisfies Meta<typeof AppSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The /design prototype's navigation, one story per persona. */
export const Subscriber: Story = { args: { persona: 'subscriber' } };
export const Designer: Story = { args: { persona: 'designer' } };
export const Admin: Story = { args: { persona: 'admin' } };

/** What the app shell passes for someone who is a designer and a SuperAdmin. */
export const AppNavigation: Story = {
	args: {
		navMain: [
			{ title: 'Inbox', url: '/inbox', icon: <InboxIcon /> },
			{ title: 'Studio', url: '/studio', icon: <LayoutDashboardIcon />, isActive: true },
			{ title: 'Admin', url: '/admin', icon: <StoreIcon /> }
		],
		footer: <NavUser user={{ name: 'Sam Okafor', email: 'sam@example.com', avatar: '' }} />
	}
};

/** Collapsed to icons, as the app starts. */
export const Collapsed: Story = {
	args: { persona: 'subscriber' },
	parameters: { sidebarOpen: false }
};

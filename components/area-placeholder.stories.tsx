import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { InboxIcon } from 'lucide-react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AreaPlaceholder } from './area-placeholder';

const meta = {
	title: 'Composite/AreaPlaceholder',
	component: AreaPlaceholder,
	args: {
		title: 'Inbox',
		icon: <InboxIcon />,
		heading: 'Nothing here yet',
		description: 'Promotions from publishers you follow will show up here.'
	},
	decorators: [
		(Story) => (
			<SidebarProvider
				className="h-[480px] flex-col"
				style={{ '--header-height': 'calc(var(--spacing) * 12)' } as React.CSSProperties}
			>
				<Story />
			</SidebarProvider>
		)
	]
} satisfies Meta<typeof AreaPlaceholder>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// 01 Overall direction · CHOSEN: option 1 with the icon sidebar of option 3
//
// Mobbin references (researched through the Mobbin MCP):
// - Notion Mail — https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf
//   Taken: neutral three-region layout, single-line rows, reading pane on the right.
// - Superhuman Mail — https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2
//   Taken: date-grouped list, sender column ahead of subject, very low chrome.
// - Givingli — https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76
//   Taken: narrow icon navigation in place of a full text sidebar.
//
// Built on the shadcn/ui `dashboard-01` block: its AppSidebar (collapsed to icons by default,
// expandable from the toggle or Cmd/Ctrl+B), SiteHeader and inset layout form the app shell.
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { InboxFilters } from './parts/inbox-filters';
import { MessageList } from './parts/message-list';
import { ReadingPane } from './parts/reading-pane';

export default function ChosenDirection() {
	return (
		<SidebarProvider
			defaultOpen={false}
			className="h-svh"
			style={
				{
					'--sidebar-width': 'calc(var(--spacing) * 72)',
					'--header-height': 'calc(var(--spacing) * 12)'
				} as React.CSSProperties
			}
		>
			<AppSidebar variant="inset" />
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">
				<SiteHeader title="Inbox">
					<InboxFilters showSearch />
				</SiteHeader>
				<ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
					<ResizablePanel defaultSize="50" minSize="30">
						<MessageList showHeader={false} />
					</ResizablePanel>
					<ResizableHandle aria-label="Resize panels" />
					<ResizablePanel defaultSize="50" minSize="30">
						<ReadingPane />
					</ResizablePanel>
				</ResizablePanelGroup>
			</SidebarInset>
		</SidebarProvider>
	);
}

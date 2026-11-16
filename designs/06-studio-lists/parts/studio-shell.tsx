// The dashboard-01 shell with the designer's navigation.
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

export function StudioShell({
	title,
	actions,
	sidebarHeader,
	sidebarFooter,
	children
}: {
	title: string;
	actions?: React.ReactNode;
	/** In place of the Unicorn Email mark, and of the user menu. */
	sidebarHeader?: React.ReactNode;
	sidebarFooter?: React.ReactNode;
	children: React.ReactNode;
}) {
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
			<AppSidebar
				variant="inset"
				persona="designer"
				header={sidebarHeader}
				footer={sidebarFooter}
			/>
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">
				<SiteHeader title={title}>{actions}</SiteHeader>
				<div className="@container/main min-h-0 flex-1 overflow-y-auto">{children}</div>
			</SidebarInset>
		</SidebarProvider>
	);
}

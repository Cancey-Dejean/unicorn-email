// The dashboard-01 shell with the designer's navigation.
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

export function StudioShell({
	title,
	actions,
	children
}: {
	title: string;
	actions?: React.ReactNode;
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
			<AppSidebar variant="inset" persona="designer" />
			<SidebarInset className="min-h-0 min-w-0 overflow-hidden">
				<SiteHeader title={title}>{actions}</SiteHeader>
				<div className="@container/main min-h-0 flex-1 overflow-y-auto">{children}</div>
			</SidebarInset>
		</SidebarProvider>
	);
}

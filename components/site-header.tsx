import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

/** The slim header: sidebar toggle, page title and one slot for actions. */
export function SiteHeader({
	title,
	titleClassName,
	children
}: {
	title: string;
	titleClassName?: string;
	children?: React.ReactNode;
}) {
	return (
		<header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
			<div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
				<SidebarTrigger className="-ms-1" />
				<Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
				<h1 className={cn('text-base font-medium', titleClassName)}>{title}</h1>
				{/* min-w-0 lets wide actions shrink (and scroll) instead of pushing past the edge. */}
				<div className="ms-auto flex min-w-0 items-center gap-2">{children}</div>
			</div>
		</header>
	);
}

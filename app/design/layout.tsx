import type { Metadata } from 'next';
import { TooltipProvider } from '@/components/ui/tooltip';

export const metadata: Metadata = { title: 'Designs · Email Mark' };

// The design prototype: the signed-off screens on mock data. Not part of the app.
export default function DesignLayout({ children }: LayoutProps<'/design'>) {
	return <TooltipProvider>{children}</TooltipProvider>;
}

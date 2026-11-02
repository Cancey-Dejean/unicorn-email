import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TooltipProvider } from '@/components/ui/tooltip';

export const metadata: Metadata = { title: 'Designs · Unicorn Email' };

// The design prototype: the signed-off screens on mock data. Not part of the app, so production
// doesn't serve it.
export default function DesignLayout({ children }: LayoutProps<'/design'>) {
	if (process.env.VERCEL_ENV === 'production') notFound();
	return <TooltipProvider>{children}</TooltipProvider>;
}

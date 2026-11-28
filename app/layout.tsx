import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';
import { AppWorker } from '@/components/providers/app-worker';
import { ConvexClerk } from '@/components/providers/convex-clerk';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { cn } from '@/lib/utils';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin']
});

export const metadata: Metadata = {
	title: 'Unicorn Email',
	description: 'Promotional email, kept out of your inbox.',
	// Installed on iPhone and iPad (issue 73): its own name under the icon, and a status bar that
	// matches the page.
	appleWebApp: { title: 'Unicorn Email', statusBarStyle: 'default' }
};

export const viewport: Viewport = {
	themeColor: [
		{ media: '(prefers-color-scheme: light)', color: '#ffffff' },
		{ media: '(prefers-color-scheme: dark)', color: '#0a0a0a' }
	]
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={cn('h-full antialiased', inter.variable, geistMono.variable, 'font-sans')}
		>
			<body className="flex min-h-full flex-col">
				<ThemeProvider>
					<AppWorker />
					{/* Inside <body> for Cache Components (Clerk Core 3). */}
					<ClerkProvider>
						<ConvexClerk>{children}</ConvexClerk>
					</ClerkProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}

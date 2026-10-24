import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';
import { ConvexClerk } from '@/components/providers/convex-clerk';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { authConfigured } from '@/lib/config';
import { cn } from '@/lib/utils';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin']
});

export const metadata: Metadata = {
	title: 'Email Mark',
	description: 'Promotional email, kept out of your inbox.'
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
					{/* Inside <body> for Cache Components (Clerk Core 3). */}
					{authConfigured ? (
						<ClerkProvider>
							<ConvexClerk>{children}</ConvexClerk>
						</ClerkProvider>
					) : (
						children
					)}
				</ThemeProvider>
			</body>
		</html>
	);
}

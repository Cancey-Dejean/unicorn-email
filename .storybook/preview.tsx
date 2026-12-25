import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/nextjs-vite';
import { Geist_Mono, Inter } from 'next/font/google';
import { sb } from 'storybook/test';
import '../app/globals.css';

// The same fonts as the root layout. On <html>, so portalled menus and tooltips get them too.
const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
document.documentElement.classList.add(inter.variable, geistMono.variable);

// Asks Clerk to confirm it's you, and stories have no Clerk.
// @ts-expect-error Storybook needs the extension, which TypeScript would rather leave out.
sb.mock(import('../components/admin/use-reverified-mutation.ts'));

const preview: Preview = {
	parameters: {
		layout: 'fullscreen',
		controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
		// Violations show as errors in the a11y panel and fail `storybook test` runs (issue 99).
		a11y: { test: 'error' }
	},
	decorators: [
		// The app themes with the `.dark` class (next-themes); the toolbar switches it here.
		withThemeByClassName({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
		(Story) => (
			<div className="bg-background font-sans text-foreground antialiased">
				<Story />
			</div>
		)
	]
};

export default preview;

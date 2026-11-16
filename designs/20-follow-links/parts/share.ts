// Mock content shared by the three follow-link options (issue 68). A publisher shares one link,
// and can put a follow button on their own website. The button is a plain link with inline
// styles: no script of ours runs on their site.
import { publishers } from '@/designs/mock/data';

export const publisher = publishers.alderOak;
export const followLink = `https://unicornemail.com/f/${publisher.slug}`;

export type ButtonStyle = 'dark' | 'light' | 'outline';
export type ButtonLabel = 'follow' | 'followOn';

export const buttonLabels: Record<ButtonLabel, string> = {
	follow: `Follow ${publisher.name}`,
	followOn: 'Follow on Unicorn Email'
};

const styles: Record<ButtonStyle, string> = {
	dark: 'background:#111;color:#fff;border:1px solid #111',
	light: 'background:#fff;color:#111;border:1px solid #e5e5e5',
	outline: 'background:transparent;color:#111;border:1px solid #111'
};

/** The code to paste: one link, styled inline. */
export function buttonCode(style: ButtonStyle = 'dark', label: ButtonLabel = 'follow') {
	return `<a href="${followLink}" style="display:inline-block;padding:10px 16px;border-radius:8px;font:500 14px/1.2 system-ui,sans-serif;text-decoration:none;${styles[style]}">${buttonLabels[label]}</a>`;
}

export const buttonClasses: Record<ButtonStyle, string> = {
	dark: 'bg-neutral-900 text-white border border-neutral-900',
	light: 'bg-white text-neutral-900 border border-neutral-200',
	outline: 'bg-transparent text-neutral-900 border border-neutral-900'
};

/** Recent public emails, for the follow page. */
export const recentEmails = [
	{ title: 'The Autumn Table: 20% off solid oak dining', sentOn: 'Nov 10' },
	{ title: 'New: the walnut side table', sentOn: 'Oct 14' }
];

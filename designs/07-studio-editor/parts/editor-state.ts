import { useRef, useState } from 'react';
import { promotions } from '@/designs/mock/data';
import { studioPublisher } from '@/designs/mock/studio';

export const widthPresets = [
	{ value: 'pane', label: 'Pane', width: 640 },
	{ value: 'immersive', label: 'Immersive', width: null },
	{ value: 'tablet', label: 'Tablet', width: 768 },
	{ value: 'mobile', label: 'Mobile', width: 375 },
	{ value: 'custom', label: 'Custom', width: null }
] as const;
export type WidthPreset = (typeof widthPresets)[number]['value'];
export const isWidthPreset = (value: unknown): value is WidthPreset =>
	widthPresets.some((p) => p.value === value);

export const saveStates = [
	{ value: 'saved', label: 'Saved' },
	{ value: 'saving', label: 'Saving' },
	{ value: 'conflict', label: 'Edit conflict' },
	{ value: 'invalid', label: 'Can’t save' }
] as const;
export type SaveState = (typeof saveStates)[number]['value'];
export const isSaveState = (value: unknown): value is SaveState =>
	saveStates.some((s) => s.value === value);

export type Check = {
	id: string;
	level: 'pass' | 'warning' | 'blocking';
	title: string;
	detail: string;
	/** Where to look, e.g. "HTML line 14". */
	where?: string;
};

export const revisions = [
	{ id: 'r6', when: 'Just now', who: 'You', note: 'Current draft' },
	{ id: 'r5', when: '20 minutes ago', who: 'You', note: 'Tasting notes section' },
	{ id: 'r4', when: 'Yesterday, 4:12 PM', who: 'Priya N.', note: 'New headline' },
	{ id: 'r3', when: 'Yesterday, 11:30 AM', who: 'You', note: 'Call to action' },
	{ id: 'r2', when: 'Oct 7', who: 'You', note: 'Started from “Single product story”' }
];

const MAX_BYTES = 200_000;
const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;

// The draft starts with one warning and one blocking problem so every result level is visible.
const startHtml = promotions.guji.html.replace(
	'<section class="notes">',
	'<img src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 8 3%27%3E%3Crect width=%278%27 height=%273%27 fill=%27%235a3a26%27/%3E%3C/svg%3E" style="display:block;width:100%">\n\t<section class="notes">'
);
const startCss = `@import url('https://fonts.example.com/serif.css');\n\n${promotions.guji.css}`;

/** The prepublish checks for a draft, in the order they are listed. */
function runChecks(html: string, css: string, preheader: string, bytes: number): Check[] {
	const list: Check[] = [];

	const script = html.search(/<script|\son\w+\s*=|javascript:/i);
	list.push(
		script >= 0
			? {
					id: 'scripts',
					level: 'blocking',
					title: 'Scripts are not allowed',
					detail: 'Remove script tags, inline event handlers and javascript: links.',
					where: `HTML line ${lineOf(html, script)}`
				}
			: { id: 'scripts', level: 'pass', title: 'No scripts', detail: 'Nothing that runs code.' }
	);

	const remote = css.search(/@import|url\(\s*['"]?http/i);
	list.push(
		remote >= 0
			? {
					id: 'remote',
					level: 'blocking',
					title: 'Remote stylesheets and fonts are not allowed',
					detail: 'Promotions cannot load anything from other sites except images.',
					where: `CSS line ${lineOf(css, remote)}`
				}
			: {
					id: 'remote',
					level: 'pass',
					title: 'No remote stylesheets or fonts',
					detail: 'All styles are in this promotion.'
				}
	);

	const insecure = html.search(/href\s*=\s*['"]http:/i);
	const links = (html.match(/href\s*=/gi) ?? []).length;
	list.push(
		insecure >= 0
			? {
					id: 'links',
					level: 'blocking',
					title: 'Links must use https',
					detail: 'Change http:// links to https://.',
					where: `HTML line ${lineOf(html, insecure)}`
				}
			: {
					id: 'links',
					level: 'pass',
					title: 'Links use https',
					detail: `${links} ${links === 1 ? 'link' : 'links'} checked.`
				}
	);

	const missingAlt = [...html.matchAll(/<img\b(?![^>]*\balt\s*=)[^>]*>/gi)];
	list.push(
		missingAlt.length
			? {
					id: 'alt',
					level: 'warning',
					title: `${missingAlt.length} ${missingAlt.length === 1 ? 'image has' : 'images have'} no alt text`,
					detail: 'Describe the image, or use alt="" if it is decorative.',
					where: `HTML line ${lineOf(html, missingAlt[0].index)}`
				}
			: { id: 'alt', level: 'pass', title: 'Images have alt text', detail: 'Or there are none.' }
	);

	list.push(
		preheader.trim()
			? {
					id: 'preheader',
					level: 'pass',
					title: 'Preheader set',
					detail: 'Shown beside the subject.'
				}
			: {
					id: 'preheader',
					level: 'warning',
					title: 'No preheader',
					detail: 'The inbox shows the subject alone. Add one line in Details.'
				}
	);

	list.push(
		bytes > MAX_BYTES
			? {
					id: 'size',
					level: 'blocking',
					title: 'Too large',
					detail: `${(bytes / 1000).toFixed(0)} kB of ${MAX_BYTES / 1000} kB allowed.`
				}
			: {
					id: 'size',
					level: 'pass',
					title: 'Size is fine',
					detail: `${(bytes / 1000).toFixed(1)} kB of ${MAX_BYTES / 1000} kB allowed.`
				}
	);

	return list;
}

/** Local behaviour shared by the editor designs. */
export function useEditor() {
	const [name, setNameState] = useState('New: walnut side table');
	const [subject, setSubjectState] = useState('New harvest: Ethiopia Guji is back');
	const [preheader, setPreheaderState] = useState('');
	const [tailwind, setTailwind] = useState(false);
	const [html, setHtmlState] = useState(startHtml);
	const [css, setCssState] = useState(startCss);
	const [file, setFile] = useState<'html' | 'css'>('html');
	const [preset, setPreset] = useState<WidthPreset>('pane');
	const [customWidth, setCustomWidth] = useState(520);
	/** What the save indicator shows; the review control can force any state. */
	const [save, setSave] = useState<SaveState>('saved');
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	/** Called on every edit: shows "Saving" briefly, then "Saved", as autosave will. */
	function touch() {
		if (save === 'conflict' || save === 'invalid') return;
		setSave('saving');
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setSave('saved'), 900);
	}
	const edited =
		<T>(set: (value: T) => void) =>
		(value: T) => {
			set(value);
			touch();
		};

	const bytes = new TextEncoder().encode(html + css).length;
	const checks = runChecks(html, css, preheader, bytes);
	const count = {
		pass: checks.filter((c) => c.level === 'pass').length,
		warning: checks.filter((c) => c.level === 'warning').length,
		blocking: checks.filter((c) => c.level === 'blocking').length
	};

	return {
		publisher: studioPublisher,
		name,
		setName: edited(setNameState),
		subject,
		setSubject: edited(setSubjectState),
		preheader,
		setPreheader: edited(setPreheaderState),
		tailwind,
		setTailwind,
		html,
		setHtml: edited(setHtmlState),
		css,
		setCss: edited(setCssState),
		file,
		setFile,
		preset,
		setPreset,
		customWidth,
		setCustomWidth,
		width:
			preset === 'custom'
				? customWidth
				: (widthPresets.find((p) => p.value === preset)?.width ?? null),
		revisionId: revisions[0].id,
		save,
		setSave,
		promotion: { html, css },
		bytes,
		checks,
		count,
		canPublish: count.blocking === 0 && save === 'saved'
	};
}

export type Editor = ReturnType<typeof useEditor>;

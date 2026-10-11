import { promotions } from '$designs/mock/data';
import { studioPublisher } from '$designs/mock/studio';

export const widthPresets = [
	{ value: 'pane', label: 'Pane', width: 640 },
	{ value: 'immersive', label: 'Immersive', width: null },
	{ value: 'tablet', label: 'Tablet', width: 768 },
	{ value: 'mobile', label: 'Mobile', width: 375 },
	{ value: 'custom', label: 'Custom', width: null }
] as const;
export type WidthPreset = (typeof widthPresets)[number]['value'];

export const saveStates = [
	{ value: 'saved', label: 'Saved' },
	{ value: 'saving', label: 'Saving' },
	{ value: 'conflict', label: 'Edit conflict' },
	{ value: 'invalid', label: 'Can’t save' }
] as const;
export type SaveState = (typeof saveStates)[number]['value'];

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

/** Local behaviour shared by the editor designs. */
export class EditorState {
	publisher = studioPublisher;
	name = $state('New: walnut side table');
	subject = $state('New harvest: Ethiopia Guji is back');
	preheader = $state('');
	tailwind = $state(false);

	html = $state(startHtml);
	css = $state(startCss);
	file = $state<'html' | 'css'>('html');

	preset = $state<WidthPreset>('pane');
	customWidth = $state(520);
	width = $derived(
		this.preset === 'custom'
			? this.customWidth
			: (widthPresets.find((p) => p.value === this.preset)?.width ?? null)
	);

	revisionId = $state(revisions[0].id);
	/** What the save indicator shows; the review control can force any state. */
	save = $state<SaveState>('saved');
	#timer: ReturnType<typeof setTimeout> | undefined;

	promotion = $derived({ html: this.html, css: this.css });
	bytes = $derived(new Blob([this.html, this.css]).size);

	checks: Check[] = $derived.by(() => {
		const list: Check[] = [];
		const add = (check: Check) => list.push(check);

		const script = this.html.search(/<script|\son\w+\s*=|javascript:/i);
		add(
			script >= 0
				? {
						id: 'scripts',
						level: 'blocking',
						title: 'Scripts are not allowed',
						detail: 'Remove script tags, inline event handlers and javascript: links.',
						where: `HTML line ${lineOf(this.html, script)}`
					}
				: { id: 'scripts', level: 'pass', title: 'No scripts', detail: 'Nothing that runs code.' }
		);

		const remote = this.css.search(/@import|url\(\s*['"]?http/i);
		add(
			remote >= 0
				? {
						id: 'remote',
						level: 'blocking',
						title: 'Remote stylesheets and fonts are not allowed',
						detail: 'Promotions cannot load anything from other sites except images.',
						where: `CSS line ${lineOf(this.css, remote)}`
					}
				: {
						id: 'remote',
						level: 'pass',
						title: 'No remote stylesheets or fonts',
						detail: 'All styles are in this promotion.'
					}
		);

		const insecure = this.html.search(/href\s*=\s*['"]http:/i);
		const links = (this.html.match(/href\s*=/gi) ?? []).length;
		add(
			insecure >= 0
				? {
						id: 'links',
						level: 'blocking',
						title: 'Links must use https',
						detail: 'Change http:// links to https://.',
						where: `HTML line ${lineOf(this.html, insecure)}`
					}
				: {
						id: 'links',
						level: 'pass',
						title: 'Links use https',
						detail: `${links} ${links === 1 ? 'link' : 'links'} checked.`
					}
		);

		const missingAlt = [...this.html.matchAll(/<img\b(?![^>]*\balt\s*=)[^>]*>/gi)];
		add(
			missingAlt.length
				? {
						id: 'alt',
						level: 'warning',
						title: `${missingAlt.length} ${missingAlt.length === 1 ? 'image has' : 'images have'} no alt text`,
						detail: 'Describe the image, or use alt="" if it is decorative.',
						where: `HTML line ${lineOf(this.html, missingAlt[0].index)}`
					}
				: { id: 'alt', level: 'pass', title: 'Images have alt text', detail: 'Or there are none.' }
		);

		add(
			this.preheader.trim()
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

		add(
			this.bytes > MAX_BYTES
				? {
						id: 'size',
						level: 'blocking',
						title: 'Too large',
						detail: `${(this.bytes / 1000).toFixed(0)} kB of ${MAX_BYTES / 1000} kB allowed.`
					}
				: {
						id: 'size',
						level: 'pass',
						title: 'Size is fine',
						detail: `${(this.bytes / 1000).toFixed(1)} kB of ${MAX_BYTES / 1000} kB allowed.`
					}
		);

		return list;
	});

	count = $derived({
		pass: this.checks.filter((c) => c.level === 'pass').length,
		warning: this.checks.filter((c) => c.level === 'warning').length,
		blocking: this.checks.filter((c) => c.level === 'blocking').length
	});
	canPublish = $derived(this.count.blocking === 0 && this.save === 'saved');

	/** Called on every edit: shows "Saving" briefly, then "Saved", as autosave will. */
	touch() {
		if (this.save === 'conflict' || this.save === 'invalid') return;
		this.save = 'saving';
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.save = 'saved'), 900);
	}
}

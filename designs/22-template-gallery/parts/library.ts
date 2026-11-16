// Mock content for the template gallery designs (issue 70): Unicorn Email's starter templates,
// Alder & Oak's own templates and past promotions, and their snippets.
import { promotions, type Promotion } from '@/designs/mock/data';
import { templates, type StudioTemplate } from '@/designs/mock/studio';

export const goals = ['Launch', 'Sale', 'Story', 'Newsletter', 'Seasonal'] as const;
export type Goal = (typeof goals)[number];

export type Starter = {
	id: string;
	name: string;
	goal: Goal;
	/** One line on what it suits. */
	blurb: string;
	/** A sample promotion standing in for the starter's content and preview. */
	source: Promotion;
};

/** Starter templates from Unicorn Email, which every publisher can start from. */
export const starters: Starter[] = [
	{
		id: 's1',
		name: 'Product launch',
		goal: 'Launch',
		blurb: 'One product, large, with what’s new about it and one button.',
		source: promotions.stride4
	},
	{
		id: 's2',
		name: 'Sale with a date',
		goal: 'Sale',
		blurb: 'The offer first, when it starts and ends, and a few things in it.',
		source: promotions.secondsSale
	},
	{
		id: 's3',
		name: 'Maker’s story',
		goal: 'Story',
		blurb: 'A long read with pictures, for how something is made.',
		source: promotions.fenwickChair
	},
	{
		id: 's4',
		name: 'Reading list',
		goal: 'Newsletter',
		blurb: 'Several picks, each with a picture, a line and a link.',
		source: promotions.readingList
	},
	{
		id: 's5',
		name: 'Seasonal collection',
		goal: 'Seasonal',
		blurb: 'A season’s range with a hero picture and a grid below.',
		source: promotions.autumnTable
	},
	{
		id: 's6',
		name: 'Field guide',
		goal: 'Story',
		blurb: 'Steps or a list, with notes, for a guide or how-to.',
		source: promotions.coastTrail
	}
];

/** Alder & Oak's own templates, from the studio mock. */
export const yourTemplates: StudioTemplate[] = templates.slice(0, 4);

export type PastPromotion = {
	id: string;
	title: string;
	sentOn: string;
	source: Promotion;
};

/** Alder & Oak's promotions that went out, to start a new one from. */
export const pastPromotions: PastPromotion[] = [
	{
		id: 'p1',
		title: promotions.autumnTable.title,
		sentOn: 'Oct 14',
		source: promotions.autumnTable
	},
	{
		id: 'p2',
		title: promotions.fenwickChair.title,
		sentOn: 'Sep 30',
		source: promotions.fenwickChair
	},
	{ id: 'p3', title: promotions.springList.title, sentOn: 'Apr 2', source: promotions.springList }
];

export type Snippet = {
	id: string;
	name: string;
	html: string;
	css: string;
	/** How many drafts use it now. */
	usedIn: number;
	updated: string;
};

const snippetCss = `body{margin:0;font-family:Georgia,serif;color:#1c1917;background:#fff}
.bar{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;border-bottom:1px solid #e7e5e4}
.bar b{font-size:18px;letter-spacing:.04em}
.bar a{font:13px Helvetica,Arial,sans-serif;color:#57534e;text-decoration:none}
.foot{padding:24px;font:12px/1.6 Helvetica,Arial,sans-serif;color:#78716c;text-align:center;background:#fafaf9}
.card{display:flex;gap:16px;padding:24px;align-items:center}
.card .pic{width:120px;height:120px;border-radius:8px;background:linear-gradient(135deg,#fde68a,#f59e0b)}
.card h3{margin:0 0 6px;font-size:18px}
.card p{margin:0 0 10px;font:14px/1.5 Helvetica,Arial,sans-serif;color:#57534e}
.btn{display:inline-block;padding:10px 18px;border-radius:6px;background:#1c1917;color:#fff;font:600 13px Helvetica,Arial,sans-serif;text-decoration:none}
.center{padding:24px;text-align:center}`;

/** Alder & Oak's snippets: pieces of HTML their promotions share. */
export const snippets: Snippet[] = [
	{
		id: 'n1',
		name: 'Header with logo',
		html: '<div class="bar"><b>ALDER &amp; OAK</b><a href="https://alderandoak.com">Visit the workshop</a></div>',
		css: snippetCss,
		usedIn: 6,
		updated: 'Oct 2'
	},
	{
		id: 'n2',
		name: 'Product card',
		html: '<div class="card"><div class="pic"></div><div><h3>Walnut side table</h3><p>Made to order in six weeks, from one walnut board.</p><a class="btn" href="https://alderandoak.com/side-table">See the table</a></div></div>',
		css: snippetCss,
		usedIn: 3,
		updated: 'Oct 10'
	},
	{
		id: 'n3',
		name: 'Shop button',
		html: '<div class="center"><a class="btn" href="https://alderandoak.com/shop">Shop the collection</a></div>',
		css: snippetCss,
		usedIn: 8,
		updated: 'Sep 21'
	},
	{
		id: 'n4',
		name: 'Footer with address',
		html: '<div class="foot">Alder &amp; Oak · 14 Mill Lane, Hebden Bridge<br/>You follow us on Unicorn Email.</div>',
		css: snippetCss,
		usedIn: 9,
		updated: 'Aug 30'
	}
];

/** The editor's HTML with a snippet added at the end, and its CSS once. */
export function withSnippet(
	editor: { html: string; css: string; setHtml: (v: string) => void; setCss: (v: string) => void },
	snippet: Snippet
) {
	editor.setHtml(`${editor.html}\n${snippet.html}`);
	if (!editor.css.includes(snippet.css)) editor.setCss(`${editor.css}\n${snippet.css}`);
}

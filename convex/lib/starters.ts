// Unicorn Email's starter templates (issue 70, design 22): plain HTML and CSS any publisher can
// start a promotion from. Starting makes the publisher's own copy, so changing these later never
// touches promotions already made. Placeholder pictures are data: images, so nothing loads from
// another site, and every link is https. `starters.test.ts` runs each through the sanitizer and
// the prepublish checks: none may have anything blocking.

export const starterGoals = ['Launch', 'Sale', 'Story', 'Newsletter', 'Seasonal'] as const;
export type StarterGoal = (typeof starterGoals)[number];

export type Starter = {
	/** Stable: promotions record which starter they came from. */
	id: string;
	name: string;
	goal: StarterGoal;
	/** One line on what it suits. */
	blurb: string;
	html: string;
	css: string;
};

/** A soft placeholder picture, as a data: image, in two colours. */
function picture(from: string, to: string, width = 600, height = 400) {
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs><rect width='${width}' height='${height}' fill='url(%23g)'/></svg>`;
	return `data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23').replace(/'/g, '%27')}`;
}

const base = `body {
	margin: 0;
	background: #f5f5f4;
	color: #1c1917;
	font-family: Helvetica, Arial, sans-serif;
}
.email {
	max-width: 600px;
	margin: 0 auto;
	background: #ffffff;
}
img {
	display: block;
	width: 100%;
	height: auto;
}
h1, h2, h3 {
	margin: 0;
	font-family: Georgia, 'Times New Roman', serif;
	font-weight: normal;
}
p {
	margin: 0;
	line-height: 1.6;
}
.pad {
	padding: 32px;
}
.eyebrow {
	font-size: 12px;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	color: #78716c;
}
.button {
	display: inline-block;
	padding: 12px 22px;
	border-radius: 6px;
	background: #1c1917;
	color: #ffffff;
	font-weight: bold;
	font-size: 14px;
	text-decoration: none;
}
.footer {
	padding: 24px 32px;
	font-size: 12px;
	color: #78716c;
	text-align: center;
}
`;

export const starters: Starter[] = [
	{
		id: 'product-launch',
		name: 'Product launch',
		goal: 'Launch',
		blurb: 'One product, large, with what’s new about it and one button.',
		html: `<main class="email">
	<section class="pad hero">
		<p class="eyebrow">New</p>
		<h1>Introducing the product name</h1>
		<p class="lede">One sentence on what it is and who it’s for.</p>
	</section>
	<img src="${picture('#a7f3d0', '#059669')}" alt="Your product photo" />
	<section class="pad facts">
		<div><strong>Detail one</strong><span>What makes it better</span></div>
		<div><strong>Detail two</strong><span>Another reason to want it</span></div>
		<div><strong>Detail three</strong><span>Price or availability</span></div>
	</section>
	<section class="pad center">
		<a class="button" href="https://example.com/product">See the product</a>
	</section>
	<p class="footer">Your business name · Your address</p>
</main>`,
		css: `${base}.hero h1 {
	margin: 8px 0 12px;
	font-size: 36px;
	line-height: 1.15;
}
.lede {
	font-size: 18px;
	color: #44403c;
}
.facts {
	display: flex;
	gap: 16px;
}
.facts div {
	flex: 1;
}
.facts strong {
	display: block;
	font-size: 15px;
}
.facts span {
	font-size: 13px;
	color: #78716c;
}
.center {
	text-align: center;
}
`
	},
	{
		id: 'sale-with-a-date',
		name: 'Sale with a date',
		goal: 'Sale',
		blurb: 'The offer first, when it starts and ends, and a few things in it.',
		html: `<main class="email">
	<section class="pad offer">
		<p class="eyebrow">Sale · Friday to Sunday</p>
		<h1>20% off everything in the collection</h1>
		<p>Starts Friday at 9am and ends Sunday at midnight.</p>
		<p class="space"><a class="button" href="https://example.com/sale">Shop the sale</a></p>
	</section>
	<section class="pad grid">
		<a href="https://example.com/item-one">
			<img src="${picture('#fecdd3', '#e11d48', 300, 300)}" alt="First item in the sale" />
			<span>Item one · <s>$40</s> $32</span>
		</a>
		<a href="https://example.com/item-two">
			<img src="${picture('#fde68a', '#d97706', 300, 300)}" alt="Second item in the sale" />
			<span>Item two · <s>$60</s> $48</span>
		</a>
	</section>
	<p class="footer">Your business name · Your address</p>
</main>`,
		css: `${base}.offer {
	text-align: center;
	background: #fff1f2;
}
.offer h1 {
	margin: 10px 0 12px;
	font-size: 34px;
	color: #9f1239;
}
.space {
	margin-top: 20px;
}
.grid {
	display: flex;
	gap: 16px;
}
.grid a {
	flex: 1;
	color: #1c1917;
	text-decoration: none;
	font-size: 14px;
}
.grid span {
	display: block;
	margin-top: 8px;
}
`
	},
	{
		id: 'makers-story',
		name: 'Maker’s story',
		goal: 'Story',
		blurb: 'A long read with pictures, for how something is made.',
		html: `<main class="email">
	<img src="${picture('#e7e5e4', '#a8a29e')}" alt="The workshop" />
	<article class="pad story">
		<p class="eyebrow">From the workshop</p>
		<h1>How it’s made, from start to finish</h1>
		<p>Start with where it begins: the material, the place, or the person who makes it.</p>
		<h2>The first step</h2>
		<p>Describe what happens, and why it’s done this way rather than the quicker way.</p>
		<img class="inset" src="${picture('#fef3c7', '#b45309')}" alt="A step in the making" />
		<h2>The finish</h2>
		<p>End with how it’s finished, and what that means for whoever owns it.</p>
		<p class="space"><a class="button" href="https://example.com/story">Read the whole story</a></p>
	</article>
	<p class="footer">Your business name · Your address</p>
</main>`,
		css: `${base}.story h1 {
	margin: 8px 0 16px;
	font-size: 32px;
	line-height: 1.2;
}
.story h2 {
	margin: 28px 0 8px;
	font-size: 22px;
}
.story p {
	font-size: 16px;
	color: #44403c;
}
.inset {
	margin: 20px 0 0;
	border-radius: 8px;
}
.space {
	margin-top: 28px;
}
`
	},
	{
		id: 'picks-list',
		name: 'Picks list',
		goal: 'Newsletter',
		blurb: 'Several picks, each with a picture, a line and a link.',
		html: `<main class="email">
	<header class="pad">
		<p class="eyebrow">This month’s picks</p>
		<h1>A few things we think you’ll like</h1>
	</header>
	<section class="pick">
		<img src="${picture('#bfdbfe', '#2563eb', 200, 200)}" alt="First pick" />
		<div><h3>First pick</h3><p>Why it’s here, in a sentence or two.</p><a href="https://example.com/one">Read more</a></div>
	</section>
	<section class="pick">
		<img src="${picture('#ddd6fe', '#7c3aed', 200, 200)}" alt="Second pick" />
		<div><h3>Second pick</h3><p>Why it’s here, in a sentence or two.</p><a href="https://example.com/two">Read more</a></div>
	</section>
	<section class="pick">
		<img src="${picture('#bbf7d0', '#16a34a', 200, 200)}" alt="Third pick" />
		<div><h3>Third pick</h3><p>Why it’s here, in a sentence or two.</p><a href="https://example.com/three">Read more</a></div>
	</section>
	<p class="footer">Your business name · Your address</p>
</main>`,
		css: `${base}header h1 {
	margin-top: 8px;
	font-size: 30px;
}
.pick {
	display: flex;
	gap: 20px;
	padding: 0 32px 24px;
	align-items: flex-start;
}
.pick img {
	width: 120px;
	border-radius: 8px;
}
.pick h3 {
	margin-bottom: 6px;
	font-size: 20px;
}
.pick p {
	font-size: 14px;
	color: #57534e;
}
.pick a {
	display: inline-block;
	margin-top: 8px;
	font-size: 14px;
	color: #1d4ed8;
}
`
	},
	{
		id: 'seasonal-collection',
		name: 'Seasonal collection',
		goal: 'Seasonal',
		blurb: 'A season’s range with a picture at the top and a grid below.',
		html: `<main class="email">
	<section class="hero">
		<p class="eyebrow">The new season</p>
		<h1>The season’s collection</h1>
		<p>A line on what’s in it and what it’s for.</p>
		<p class="space"><a class="button" href="https://example.com/collection">See the collection</a></p>
	</section>
	<img src="${picture('#fed7aa', '#c2410c')}" alt="The collection" />
	<section class="pad grid">
		<div><img src="${picture('#fef3c7', '#ca8a04', 200, 200)}" alt="First piece" /><span>First piece</span></div>
		<div><img src="${picture('#ffedd5', '#ea580c', 200, 200)}" alt="Second piece" /><span>Second piece</span></div>
		<div><img src="${picture('#fee2e2', '#b91c1c', 200, 200)}" alt="Third piece" /><span>Third piece</span></div>
	</section>
	<p class="footer">Your business name · Your address</p>
</main>`,
		css: `${base}.hero {
	padding: 40px 32px 28px;
	text-align: center;
	background: #fff7ed;
}
.hero h1 {
	margin: 10px 0 10px;
	font-size: 34px;
}
.space {
	margin-top: 20px;
}
.grid {
	display: flex;
	gap: 12px;
}
.grid div {
	flex: 1;
	font-size: 13px;
	text-align: center;
}
.grid img {
	border-radius: 6px;
}
.grid span {
	display: block;
	margin-top: 6px;
}
`
	}
];

export const starterById = (id: string) => starters.find((s) => s.id === id);

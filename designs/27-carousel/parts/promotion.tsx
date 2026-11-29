'use client';

// A sample interactive promotion from Alder & Oak, with a slot where the designer placed the
// carousel, and the page around it: the promotion as a reader sees it, and beside it what the
// designer sets and styles. In the app the promotion renders in the frame on the third origin and
// the carousel in its own shadow root; here they are plain elements.
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { publishers } from '@/designs/mock/data';
import { cn } from '@/lib/utils';
import type { Engagement } from './slides';

const publisher = publishers.alderOak;

export function Page({
	promotion,
	spec,
	reported,
	narrow
}: {
	promotion: ReactNode;
	spec: ReactNode;
	reported: Engagement[];
	/** Shows the promotion at a phone's width, as in a narrow reading pane. */
	narrow?: boolean;
}) {
	return (
		<main className="min-h-svh bg-muted/40 px-4 pt-8 pb-36">
			<div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,600px)_minmax(0,1fr)] lg:items-start">
				<section aria-label="The promotion, as readers see it" className="flex flex-col gap-2">
					<p className="text-sm text-muted-foreground">
						As readers see it{narrow && ', 360 pixels wide'}
					</p>
					<div className={cn(narrow && 'max-w-[360px]')}>{promotion}</div>
					<p className="text-xs text-muted-foreground" aria-live="polite">
						Reported so far:{' '}
						{reported.length === 0 ? (
							'nothing'
						) : (
							<span className="font-mono">{reported.join(', ')}</span>
						)}
					</p>
				</section>
				<section aria-label="For designers" className="flex flex-col gap-2">
					<p className="text-sm text-muted-foreground">For designers</p>
					{spec}
				</section>
			</div>
		</main>
	);
}

/** The promotion, with the carousel where `children` is. */
export function Promotion({ children, styled }: { children: ReactNode; styled?: boolean }) {
	return (
		<article
			className={cn(
				'overflow-hidden rounded-xl border bg-white text-stone-900 shadow-sm',
				styled && 'border-emerald-950 bg-[#f4efe6] font-serif text-emerald-950'
			)}
		>
			<header className="flex items-center gap-2 px-6 pt-5">
				<span
					aria-hidden
					className={cn(
						'grid size-8 place-items-center rounded-full bg-gradient-to-br text-xs font-semibold text-white',
						publisher.art
					)}
				>
					{publisher.initials}
				</span>
				<span className="text-sm font-medium">{publisher.name}</span>
			</header>
			<div className="flex flex-col gap-1.5 px-6 pt-5 pb-5 text-center">
				<h1 className={cn('text-2xl font-semibold text-balance', styled && 'font-normal')}>
					The Winter Collection, 30% off
				</h1>
				<p className={cn('text-sm text-stone-600', styled && 'text-emerald-900/80')}>
					Five pieces, made to order in oak, walnut and ash.
				</p>
			</div>
			{children}
			<div className="flex justify-center px-6 py-7">
				<a
					href="#shop"
					className={cn(
						'rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white',
						styled && 'rounded-none border border-emerald-950 bg-transparent text-emerald-950'
					)}
				>
					Shop the collection
				</a>
			</div>
			<footer
				className={cn(
					'border-t px-6 py-4 text-xs text-stone-500',
					styled && 'border-emerald-950/20 text-emerald-900/70'
				)}
			>
				Free delivery on orders over $800. Sale prices apply to orders placed before 31 December.
			</footer>
		</article>
	);
}

type Row = { name: string; type: string; note: string };

/** The props every option shares. Options add their own after these. */
export const sharedProps: Row[] = [
	{
		name: 'label',
		type: 'text, 60',
		note: 'Names the carousel for screen readers. "Winter collection".'
	},
	{
		name: 'slides',
		type: 'list, 2 to 10',
		note: 'Each slide: image, alt (text, 160), title (text, 60), and optional caption (text, 120), link (https) and linkText (text, 30).'
	},
	{
		name: 'aspect',
		type: 'enum',
		note: 'The shape of every image: landscape (4:3, the default), square or portrait (4:5).'
	}
];

/** What the designer sets and styles: the props, events, custom properties and parts. */
export function Spec({
	summary,
	props,
	properties,
	parts,
	css,
	notes
}: {
	summary: string;
	props: Row[];
	properties: { name: string; note: string }[];
	parts: { name: string; note: string }[];
	css: string;
	notes: { label: string; text: string }[];
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					Carousel <Badge variant="secondary">carousel@1.0.0</Badge>
				</CardTitle>
				<CardDescription>{summary}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-5">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Prop</TableHead>
							<TableHead>Type</TableHead>
							<TableHead>What it does</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{props.map((p) => (
							<TableRow key={p.name}>
								<TableCell className="font-mono text-xs">{p.name}</TableCell>
								<TableCell className="text-xs text-muted-foreground">{p.type}</TableCell>
								<TableCell className="text-xs whitespace-normal">{p.note}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
				<List
					title="Events"
					items={[
						{ name: 'browsed', note: 'the reader moved past the first slide' },
						{ name: 'opened', note: 'the reader opened a slide’s link' }
					]}
				/>
				<div className="grid gap-4 sm:grid-cols-2">
					<List title="Custom properties" items={properties} />
					<List title="Parts" items={parts} />
				</div>
				<div className="flex flex-col gap-2">
					<h3 className="text-sm font-medium">Styled by the designer</h3>
					<pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed">
						{dedent(css)}
					</pre>
				</div>
				<Separator />
				<dl className="flex flex-col gap-2 text-sm">
					{notes.map((n) => (
						<div key={n.label}>
							<dt className="font-medium">{n.label}</dt>
							<dd className="text-muted-foreground">{n.text}</dd>
						</div>
					))}
				</dl>
			</CardContent>
		</Card>
	);
}

/** The CSS sample without the indentation the formatter gives it in the source. */
function dedent(text: string) {
	const lines = text.split('\n').filter((line) => line.trim() !== '');
	const indent = Math.min(...lines.map((line) => /^\s*/.exec(line)![0].length));
	return lines.map((line) => line.slice(indent).replaceAll('\t', '  ')).join('\n');
}

function List({ title, items }: { title: string; items: { name: string; note: string }[] }) {
	return (
		<div className="flex flex-col gap-2">
			<h3 className="text-sm font-medium">{title}</h3>
			<ul className="flex flex-col gap-1.5">
				{items.map((i) => (
					<li key={i.name} className="text-xs">
						<code className="font-mono">{i.name}</code>
						<span className="text-muted-foreground"> · {i.note}</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/** Notes every option shares; each adds its own. */
export const sharedNotes = [
	{
		label: 'Never moves by itself',
		text: 'No autoplay: a slide changes only when the reader asks, so nothing moves that they have to stop.'
	},
	{
		label: 'Screen readers and keyboard',
		text: 'A region named by label. Every control is a button the reader reaches with Tab, named for what it does ("Next slide", "Show slide 3: The Ash hall bench"); each image keeps its alt text, and a polite announcement says which slide is showing after the reader moves. Slides out of view are hidden from screen readers.'
	},
	{
		label: 'Links',
		text: 'A slide’s link opens in a new tab through the bridge, only on the reader’s click. Slides without one have no link.'
	},
	{
		label: 'Without script',
		text: 'The slot stays empty. Put the pieces, or the first one, in the static version.'
	}
];

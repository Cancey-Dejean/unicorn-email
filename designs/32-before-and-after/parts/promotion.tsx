'use client';

// A sample interactive promotion from Alder & Oak, with a slot where the designer placed the
// before-and-after slider, and the page around it: the promotion as a reader sees it, and beside it what the designer
// sets and styles. In the app the promotion renders in the frame on the third origin and the
// slider in its own shadow root; here they are plain elements.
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
import type { Engagement } from './compare';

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
			<div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,600px)_minmax(0,1fr)] lg:items-start">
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

/** The promotion, with the slider where `children` is. */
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
					Bring your table back
				</h1>
				<p className={cn('text-sm text-stone-600', styled && 'text-emerald-900/80')}>
					We collect it, sand it and oil it, and bring it home in two weeks. From $240.
				</p>
			</div>
			{children}
			<div className="flex justify-center px-6 py-7">
				<a
					href="#book"
					className={cn(
						'rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white',
						styled && 'rounded-none border border-emerald-950 bg-transparent text-emerald-950'
					)}
				>
					Book a collection
				</a>
			</div>
			<footer
				className={cn(
					'border-t px-6 py-4 text-xs text-stone-500',
					styled && 'border-emerald-950/20 text-emerald-900/70'
				)}
			>
				Solid wood tables of any make. Collection and delivery included within 50 miles.
			</footer>
		</article>
	);
}

type Row = { name: string; type: string; note: string };

/** The props every option shares. Options add their own after these. */
export const sharedProps: Row[] = [
	{ name: 'title', type: 'text, 80', note: 'Shown above the pictures, and names the slider.' },
	{
		name: 'before',
		type: 'image, alt, label',
		note: 'The picture, what it shows (text, 160), and its label (text, 24, “Before” if left out).'
	},
	{ name: 'after', type: 'image, alt, label', note: 'The same, with “After” if left out.' },
	{
		name: 'aspect',
		type: 'landscape, square or portrait',
		note: 'The shape of both pictures. Optional, landscape if left out.'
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
					Before and after <Badge variant="secondary">before-after@1.0.0</Badge>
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
					items={[{ name: 'compared', note: 'the reader used it for the first time, once' }]}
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
		label: 'The pictures',
		text: 'Take both from the same spot, in the same shape. Each fills the frame, so a different shape is cropped at the edges.'
	},
	{
		label: 'Reports',
		text: 'compared, once. How far the reader moved it is never sent.'
	},
	{
		label: 'Without script',
		text: 'The slot stays empty. Put both pictures in the static version, one above the other.'
	}
];

'use client';

// A sample interactive promotion from Alder & Oak, with a slot where the designer placed the
// countdown, and the page around it: the promotion as a reader sees it, and beside it what the
// designer sets and styles. In the app the promotion renders in the frame on the third origin and
// the countdown in its own shadow root; here they are plain elements.
import type { CSSProperties, ReactNode } from 'react';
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

const publisher = publishers.alderOak;

export function Page({ promotion, spec }: { promotion: ReactNode; spec: ReactNode }) {
	return (
		<main className="min-h-svh bg-muted/40 px-4 pt-8 pb-36">
			<div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,600px)_minmax(0,1fr)] lg:items-start">
				<section aria-label="The promotion, as readers see it" className="flex flex-col gap-2">
					<p className="text-sm text-muted-foreground">As readers see it</p>
					{promotion}
				</section>
				<section aria-label="For designers" className="flex flex-col gap-2">
					<p className="text-sm text-muted-foreground">For designers</p>
					{spec}
				</section>
			</div>
		</main>
	);
}

/** The promotion, with the countdown where `children` is. `top` sits above the hero. */
export function Promotion({
	children,
	top,
	styled,
	style
}: {
	children: ReactNode;
	top?: ReactNode;
	/** The designer's own look, as in the Styled scene. */
	styled?: boolean;
	style?: CSSProperties;
}) {
	return (
		<article
			style={style}
			className={cn(
				'overflow-hidden rounded-xl border bg-white text-stone-900 shadow-sm',
				styled && 'border-emerald-950 bg-[#f4efe6] font-serif text-emerald-950'
			)}
		>
			{top}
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
			<div
				aria-hidden
				className={cn(
					'mx-6 mt-4 aspect-[16/7] rounded-lg bg-gradient-to-br',
					styled ? 'from-emerald-800 to-emerald-950' : 'from-amber-100 to-orange-300'
				)}
			/>
			<div className="flex flex-col items-center gap-5 px-6 py-7 text-center">
				<div className="flex flex-col gap-1.5">
					<h1 className={cn('text-2xl font-semibold text-balance', styled && 'font-normal')}>
						The Winter Sale: 30% off every table
					</h1>
					<p className={cn('text-sm text-stone-600', styled && 'text-emerald-900/80')}>
						Oak, walnut and ash, made to order. Prices go back up when the sale ends.
					</p>
				</div>
				{children}
				<a
					href="#shop"
					className={cn(
						'rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white',
						styled && 'rounded-none border border-emerald-950 bg-transparent text-emerald-950'
					)}
				>
					Shop the sale
				</a>
			</div>
			<footer
				className={cn(
					'border-t px-6 py-4 text-xs text-stone-500',
					styled && 'border-emerald-950/20 text-emerald-900/70'
				)}
			>
				Free delivery on tables over $800. Sale prices apply to orders placed before the end.
			</footer>
		</article>
	);
}

type Row = { name: string; type: string; note: string };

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
					Countdown <Badge variant="secondary">countdown@1.0.0</Badge>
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
		label: 'Screen readers',
		text: 'role="timer" with a label in whole units ("Sale ends in 2 days 4 hours"), so it changes at most once a minute and nothing is announced on its own.'
	},
	{
		label: 'Off screen',
		text: 'Stops updating while scrolled out of view or the tab is hidden, and catches up when it comes back.'
	},
	{
		label: 'When it ends',
		text: 'Shows the ended text and reports one ended event; it never hides the rest of the promotion.'
	}
];

'use client';

// 22 Template gallery and snippets · Option 1: One place to start
//
// New promotion opens one full-page picker for everything a promotion can start from: Unicorn
// Email's starters (by goal), your templates, and your past promotions, copied. Pick one, name
// the promotion, start. In the editor, Snippets opens a small dialog of your saved pieces of
// HTML (header, footer, product card) to insert, or to make a new one.
//
// Mobbin references (researched through the Mobbin MCP):
// - Mailchimp — https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52
//   Taken: choosing a template in a full-page view over the app, with a close in the corner.
// - Squarespace — https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279
//   Taken: goals as tabs across the top, "Previously used" among them, and Start blank.
// - Kit — https://mobbin.com/screens/547b43d7-4183-401a-bb28-f9fb1ce7b47f
//   Taken: "Add a snippet" as a small dialog over the editor, with search and Create.
import { CheckIcon, PlusIcon, PuzzleIcon, SearchIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useEditor } from '@/designs/07-studio-editor/parts/editor-state';
import { cn } from '@/lib/utils';
import { Controls } from './parts/controls';
import { EditorFrame } from './parts/editor-frame';
import {
	goals,
	pastPromotions,
	snippets as initialSnippets,
	starters,
	withSnippet,
	yourTemplates,
	type Goal,
	type Snippet
} from './parts/library';
import { Thumb } from './parts/thumb';

type View = 'start' | 'editor';
type Source = 'starters' | 'yours' | 'past';
type Pick = { id: string; name: string };

export default function OnePlaceToStart() {
	const [view, setView] = useState<View>('start');
	const controls = (
		<Controls
			value={view}
			onChange={setView}
			views={[
				{ value: 'start', label: 'New promotion' },
				{ value: 'editor', label: 'Snippets in the editor' }
			]}
		/>
	);
	return (
		<>
			{controls}
			{view === 'start' ? <StartPicker /> : <EditorWithSnippets />}
		</>
	);
}

export function StartPicker() {
	const [source, setSource] = useState<Source>('starters');
	const [goal, setGoal] = useState<Goal | 'all'>('all');
	const [picked, setPicked] = useState<Pick | null>(null);
	const [title, setTitle] = useState('');

	const cards: {
		id: string;
		name: string;
		line: string;
		source: (typeof starters)[number]['source'];
	}[] =
		source === 'starters'
			? starters
					.filter((s) => goal === 'all' || s.goal === goal)
					.map((s) => ({
						id: s.id,
						name: s.name,
						line: `${s.goal} · ${s.blurb}`,
						source: s.source
					}))
			: source === 'yours'
				? yourTemplates.map((t) => ({
						id: t.id,
						name: t.name,
						line: `Updated ${t.updated} · used in ${t.usedIn}`,
						source: t.source
					}))
				: pastPromotions.map((p) => ({
						id: p.id,
						name: p.title,
						line: `Sent ${p.sentOn} · a copy, to change`,
						source: p.source
					}));

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="flex items-center gap-3 border-b px-4 py-3 md:px-6">
				<h1 className="flex-1 text-lg font-semibold">Start a promotion</h1>
				<Button variant="ghost" size="sm">
					<PlusIcon />
					Start blank
				</Button>
				<Button variant="ghost" size="icon-sm" aria-label="Close">
					<XIcon />
				</Button>
			</header>
			<div className="grid gap-4 px-4 pt-4 md:px-6">
				<Tabs value={source} onValueChange={(value) => setSource(value as Source)}>
					<TabsList>
						<TabsTrigger value="starters">Starters</TabsTrigger>
						<TabsTrigger value="yours">Your templates · {yourTemplates.length}</TabsTrigger>
						<TabsTrigger value="past">Past promotions · {pastPromotions.length}</TabsTrigger>
					</TabsList>
				</Tabs>
				{source === 'starters' ? (
					<ToggleGroup
						size="sm"
						variant="outline"
						value={[goal]}
						onValueChange={(value) => setGoal((value[0] as Goal | undefined) ?? 'all')}
						aria-label="Goal"
						className="flex-wrap"
					>
						<ToggleGroupItem value="all">All</ToggleGroupItem>
						{goals.map((g) => (
							<ToggleGroupItem key={g} value={g}>
								{g}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				) : null}
				{source === 'starters' ? (
					<p className="text-sm text-muted-foreground">
						Made by Unicorn Email and checked like any promotion. Your copy is yours to change.
					</p>
				) : null}
			</div>
			<ul className="grid flex-1 content-start gap-4 p-4 pb-28 sm:grid-cols-2 md:px-6 lg:grid-cols-3">
				{cards.map((card) => {
					const selected = picked?.id === card.id;
					return (
						<li key={card.id}>
							<button
								type="button"
								aria-pressed={selected}
								onClick={() => {
									setPicked({ id: card.id, name: card.name });
									if (!title) setTitle(source === 'past' ? `${card.name} (again)` : '');
								}}
								className={cn(
									'grid w-full gap-2 rounded-lg p-2 text-start outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50',
									selected && 'bg-accent ring-2 ring-primary'
								)}
							>
								<Thumb source={card.source} name={card.name} />
								<span className="flex items-start gap-2">
									<span className="grid min-w-0 flex-1">
										<span className="truncate text-sm font-medium">{card.name}</span>
										<span className="line-clamp-2 text-xs text-muted-foreground">{card.line}</span>
									</span>
									{selected ? <CheckIcon className="size-4 shrink-0 text-primary" /> : null}
								</span>
							</button>
						</li>
					);
				})}
			</ul>
			{picked ? (
				<footer className="fixed inset-x-0 bottom-0 border-t bg-background px-4 py-3 md:px-6">
					<form
						className="mx-auto flex max-w-4xl flex-wrap items-end gap-3"
						onSubmit={(event) => event.preventDefault()}
					>
						<div className="grid min-w-56 flex-1 gap-1.5">
							<Label htmlFor="title">Promotion name</Label>
							<Input
								id="title"
								value={title}
								placeholder="New: walnut side table"
								onChange={(e) => setTitle(e.target.value)}
							/>
						</div>
						<p className="text-sm text-muted-foreground max-sm:basis-full">
							From <span className="font-medium text-foreground">{picked.name}</span>
						</p>
						<Button type="submit">Start promotion</Button>
					</form>
				</footer>
			) : null}
		</div>
	);
}

function EditorWithSnippets() {
	const editor = useEditor();
	const [open, setOpen] = useState(false);
	return (
		<EditorFrame
			editor={editor}
			actions={
				<Button variant="outline" size="sm" className="rounded-full" onClick={() => setOpen(true)}>
					<PuzzleIcon />
					Snippets
				</Button>
			}
		>
			<SnippetDialog
				open={open}
				onOpenChange={setOpen}
				onInsert={(snippet) => {
					withSnippet(editor, snippet);
					setOpen(false);
				}}
			/>
		</EditorFrame>
	);
}

function SnippetDialog({
	open,
	onOpenChange,
	onInsert
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onInsert: (snippet: Snippet) => void;
}) {
	const [list, setList] = useState(initialSnippets);
	const [query, setQuery] = useState('');
	const [making, setMaking] = useState(false);
	const [name, setName] = useState('');
	const [html, setHtml] = useState('');
	const shown = list.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{making ? 'New snippet' : 'Snippets'}</DialogTitle>
					<DialogDescription>
						{making
							? 'A piece of HTML your promotions share. Inserting one copies it in, so later changes to it don’t reach promotions already sent.'
							: 'Insert adds a copy at the end of the HTML, with its CSS.'}
					</DialogDescription>
				</DialogHeader>
				{making ? (
					<form
						className="grid gap-4"
						onSubmit={(event) => {
							event.preventDefault();
							if (!name.trim() || !html.trim()) return;
							setList([
								{ id: crypto.randomUUID(), name, html, css: '', usedIn: 0, updated: 'Just now' },
								...list
							]);
							setMaking(false);
							setName('');
							setHtml('');
						}}
					>
						<div className="grid gap-1.5">
							<Label htmlFor="snippet-name">Name</Label>
							<Input id="snippet-name" value={name} onChange={(e) => setName(e.target.value)} />
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="snippet-html">HTML</Label>
							<Textarea
								id="snippet-html"
								value={html}
								onChange={(e) => setHtml(e.target.value)}
								className="min-h-32 font-mono text-xs"
							/>
						</div>
						<div className="flex justify-end gap-2">
							<Button type="button" variant="ghost" onClick={() => setMaking(false)}>
								Cancel
							</Button>
							<Button type="submit">Save snippet</Button>
						</div>
					</form>
				) : (
					<div className="grid gap-3">
						<InputGroup>
							<InputGroupAddon>
								<SearchIcon />
							</InputGroupAddon>
							<InputGroupInput
								placeholder="Find a snippet"
								aria-label="Find a snippet"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
							/>
						</InputGroup>
						<ul className="grid max-h-80 gap-2 overflow-y-auto">
							{shown.map((s) => (
								<li key={s.id} className="flex items-center gap-3 rounded-lg border p-2">
									<Thumb
										source={{ html: s.html, css: s.css }}
										name={s.name}
										scale="half"
										className="w-28 shrink-0"
									/>
									<span className="grid min-w-0 flex-1">
										<span className="truncate text-sm font-medium">{s.name}</span>
										<span className="text-xs text-muted-foreground">
											In {s.usedIn} drafts · {s.updated}
										</span>
									</span>
									<Button size="sm" variant="secondary" onClick={() => onInsert(s)}>
										Insert
									</Button>
								</li>
							))}
						</ul>
						<Button variant="outline" onClick={() => setMaking(true)}>
							<PlusIcon />
							New snippet
						</Button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

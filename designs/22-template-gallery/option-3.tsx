'use client';

// 22 Template gallery and snippets · Option 3: A library with a large preview
//
// Templates becomes a Library: what to start from down the left (Unicorn Email's starters by
// goal, your templates, past promotions, snippets), small cards in the middle, and the chosen
// one large on the right, with Start a promotion. In the editor, select some HTML and save it as
// a snippet; Snippets lists them to insert.
//
// Mobbin references (researched through the Mobbin MCP):
// - Flodesk — https://mobbin.com/screens/ae778614-ca13-466e-a21e-514fb7de721a
//   Taken: "What's your goal?" as a plain list down the left of the templates.
// - Salesforce — https://mobbin.com/screens/54491d87-66f5-49cb-a229-47e179f62c29
//   Taken: the layouts as small cards with a large preview of the chosen one beside them.
// - Flodesk — https://mobbin.com/screens/ce6cd555-f787-4cac-98ff-29ced8bc4eeb
//   Taken: saved blocks as a column of previews beside the email, to drop back in.
import { BookmarkPlusIcon, PuzzleIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { useEditor } from '@/designs/07-studio-editor/parts/editor-state';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import type { PromotionSource } from '@/lib/promotion-document';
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
	type Goal
} from './parts/library';
import { Thumb } from './parts/thumb';

type View = 'library' | 'editor';
type Shelf = Goal | 'all' | 'yours' | 'past' | 'snippets';
type Item = {
	id: string;
	name: string;
	line: string;
	source: PromotionSource;
	kind: 'starter' | 'template' | 'past' | 'snippet';
};

export default function LibraryWithPreview() {
	const [view, setView] = useState<View>('library');
	return (
		<>
			<Controls
				value={view}
				onChange={setView}
				views={[
					{ value: 'library', label: 'Library' },
					{ value: 'editor', label: 'Snippets in the editor' }
				]}
			/>
			{view === 'library' ? <Library /> : <EditorWithSaving />}
		</>
	);
}

function itemsOn(shelf: Shelf): Item[] {
	if (shelf === 'yours') {
		return yourTemplates.map((t) => ({
			id: t.id,
			name: t.name,
			line: `Your template · used in ${t.usedIn}`,
			source: t.source,
			kind: 'template'
		}));
	}
	if (shelf === 'past') {
		return pastPromotions.map((p) => ({
			id: p.id,
			name: p.title,
			line: `Sent ${p.sentOn}`,
			source: p.source,
			kind: 'past'
		}));
	}
	if (shelf === 'snippets') {
		return initialSnippets.map((s) => ({
			id: s.id,
			name: s.name,
			line: `Snippet · in ${s.usedIn} drafts`,
			source: { html: s.html, css: s.css },
			kind: 'snippet'
		}));
	}
	return starters
		.filter((s) => shelf === 'all' || s.goal === shelf)
		.map((s) => ({ id: s.id, name: s.name, line: s.blurb, source: s.source, kind: 'starter' }));
}

const kindAction: Record<Item['kind'], string> = {
	starter: 'Start a promotion',
	template: 'Start a promotion',
	past: 'Start a copy',
	snippet: 'Edit snippet'
};

function Library() {
	const [shelf, setShelf] = useState<Shelf>('all');
	const items = itemsOn(shelf);
	const [chosenId, setChosenId] = useState(items[0]?.id);
	const chosen = items.find((i) => i.id === chosenId) ?? items[0];

	const shelfButton = (value: Shelf, label: string) => (
		<li key={value}>
			<button
				type="button"
				aria-current={shelf === value ? 'true' : undefined}
				onClick={() => {
					setShelf(value);
					setChosenId(itemsOn(value)[0]?.id);
				}}
				className={cn(
					'w-full rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent',
					shelf === value ? 'bg-accent font-medium' : 'text-muted-foreground'
				)}
			>
				{label}
			</button>
		</li>
	);

	return (
		<StudioShell title="Library">
			<div className="grid min-h-full gap-4 p-4 lg:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1.2fr)] lg:p-6">
				<nav aria-label="Library" className="grid content-start gap-4">
					<div className="grid gap-1">
						<h2 className="px-2 text-xs font-medium text-muted-foreground">Starters</h2>
						<ul className="grid">
							{shelfButton('all', 'All starters')}
							{goals.map((g) => shelfButton(g, g))}
						</ul>
					</div>
					<div className="grid gap-1">
						<h2 className="px-2 text-xs font-medium text-muted-foreground">Yours</h2>
						<ul className="grid">
							{shelfButton('yours', 'Templates')}
							{shelfButton('past', 'Past promotions')}
							{shelfButton('snippets', 'Snippets')}
						</ul>
					</div>
				</nav>
				<ul className="grid content-start gap-3 sm:grid-cols-2">
					{items.map((item) => (
						<li key={item.id}>
							<button
								type="button"
								aria-pressed={item.id === chosen?.id}
								onClick={() => setChosenId(item.id)}
								className={cn(
									'grid w-full gap-1.5 rounded-lg p-1.5 text-start hover:bg-accent/50',
									item.id === chosen?.id && 'bg-accent ring-2 ring-primary'
								)}
							>
								<Thumb
									source={item.source}
									name={item.name}
									scale={item.kind === 'snippet' ? 'half' : 'quarter'}
								/>
								<span className="truncate text-sm font-medium">{item.name}</span>
							</button>
						</li>
					))}
				</ul>
				{chosen ? (
					<section
						aria-label={`Preview of ${chosen.name}`}
						className="grid min-h-[32rem] grid-rows-[auto_1fr] gap-3 rounded-xl border p-3 lg:sticky lg:top-4"
					>
						<div className="flex flex-wrap items-start gap-3">
							<div className="grid min-w-0 flex-1">
								<h2 className="font-medium">{chosen.name}</h2>
								<p className="text-sm text-muted-foreground">{chosen.line}</p>
							</div>
							{chosen.kind === 'starter' ? (
								<Button size="sm" variant="outline">
									Copy to your templates
								</Button>
							) : null}
							<Button size="sm">{kindAction[chosen.kind]}</Button>
						</div>
						<div className="overflow-hidden rounded-lg border bg-white">
							<PromotionFrame promotion={chosen.source} title={`Preview of ${chosen.name}`} />
						</div>
					</section>
				) : null}
			</div>
		</StudioShell>
	);
}

export function EditorWithSaving() {
	const editor = useEditor();
	const [open, setOpen] = useState(true);
	const [list, setList] = useState(initialSnippets);
	const [saving, setSaving] = useState(false);
	const [name, setName] = useState('');
	// Stands in for the HTML selected in the code panel.
	const selection = '<p class="note">Made to order in six weeks.</p>';

	return (
		<EditorFrame
			editor={editor}
			actions={
				<>
					<Button
						variant="outline"
						size="sm"
						className="rounded-full"
						onClick={() => {
							setOpen(true);
							setSaving(true);
						}}
					>
						<BookmarkPlusIcon />
						Save selection
					</Button>
					<Button
						variant="outline"
						size="sm"
						className="rounded-full"
						onClick={() => setOpen(true)}
					>
						<PuzzleIcon />
						Snippets
					</Button>
				</>
			}
		>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent side="right" className="sm:max-w-sm">
					<SheetHeader>
						<SheetTitle>Snippets</SheetTitle>
						<SheetDescription>
							Select some HTML in the code and save it here, to insert in any promotion.
						</SheetDescription>
					</SheetHeader>
					<div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 pb-4">
						{saving ? (
							<form
								className="grid gap-3 rounded-lg border bg-muted/40 p-3"
								onSubmit={(event) => {
									event.preventDefault();
									if (!name.trim()) return;
									setList([
										{
											id: crypto.randomUUID(),
											name,
											html: selection,
											css: '',
											usedIn: 0,
											updated: 'Just now'
										},
										...list
									]);
									setSaving(false);
									setName('');
								}}
							>
								<p className="text-sm font-medium">Save the selected HTML</p>
								<pre className="overflow-x-auto rounded bg-background p-2 font-mono text-xs">
									{selection}
								</pre>
								<div className="grid gap-1.5">
									<Label htmlFor="snippet-name">Name</Label>
									<Input id="snippet-name" value={name} onChange={(e) => setName(e.target.value)} />
								</div>
								<div className="flex justify-end gap-2">
									<Button type="button" size="sm" variant="ghost" onClick={() => setSaving(false)}>
										Cancel
									</Button>
									<Button type="submit" size="sm">
										Save snippet
									</Button>
								</div>
							</form>
						) : null}
						<ul className="grid gap-3">
							{list.map((s) => (
								<li key={s.id} className="grid gap-1.5">
									<Thumb source={{ html: s.html, css: s.css }} name={s.name} scale="half" />
									<div className="flex items-center gap-2">
										<span className="min-w-0 flex-1 truncate text-sm">{s.name}</span>
										<Button size="sm" variant="secondary" onClick={() => withSnippet(editor, s)}>
											Insert
										</Button>
									</div>
								</li>
							))}
						</ul>
					</div>
				</SheetContent>
			</Sheet>
		</EditorFrame>
	);
}

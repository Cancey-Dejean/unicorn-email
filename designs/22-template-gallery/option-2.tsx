'use client';

// 22 Template gallery and snippets · Option 2: Templates page with sections
//
// The studio's Templates page gains Unicorn Email's starters above your own templates, and a
// Snippets tab beside them for the pieces of HTML promotions share. Each promotion's menu gets
// Duplicate and Save as template. In the editor, snippets sit in a panel beside the code.
//
// Mobbin references (researched through the Mobbin MCP):
// - Wix — https://mobbin.com/screens/29f7f87b-1b77-4d1e-aff4-58b048535a76
//   Taken: "Designed templates" as a section of tall previews named by what they're for.
// - Airtable — https://mobbin.com/screens/a2f280ad-4f7f-4b90-aca0-669408121693
//   Taken: a duplicate dialog with the new name and switches for what comes along.
// - Pipedrive — https://mobbin.com/screens/638a2296-7814-4e7f-bb54-9068e8b1a22d
//   Taken: saved rows as a searchable column of previews beside the email.
import { EllipsisIcon, PlusIcon, PuzzleIcon, SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEditor } from '@/designs/07-studio-editor/parts/editor-state';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from './parts/controls';
import { EditorFrame } from './parts/editor-frame';
import {
	pastPromotions,
	snippets,
	starters,
	withSnippet,
	yourTemplates,
	type PastPromotion
} from './parts/library';
import { Thumb } from './parts/thumb';

type View = 'templates' | 'promotions' | 'editor';

export default function TemplatesPageWithSections() {
	const [view, setView] = useState<View>('templates');
	return (
		<>
			<Controls
				value={view}
				onChange={setView}
				views={[
					{ value: 'templates', label: 'Templates' },
					{ value: 'promotions', label: 'Duplicate' },
					{ value: 'editor', label: 'Snippets in the editor' }
				]}
			/>
			{view === 'templates' ? <TemplatesPage /> : null}
			{view === 'promotions' ? <PromotionsWithDuplicate /> : null}
			{view === 'editor' ? <EditorWithPanel /> : null}
		</>
	);
}

function ItemMenu({ name, items }: { name: string; items: string[] }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`} />}
			>
				<EllipsisIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-48">
				{items.map((item) => (
					<DropdownMenuItem key={item}>{item}</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function TemplatesPage() {
	return (
		<StudioShell
			title="Templates"
			actions={
				<Button size="sm">
					<PlusIcon />
					New template
				</Button>
			}
		>
			<Tabs defaultValue="templates" className="gap-0 p-4 lg:p-6">
				<TabsList>
					<TabsTrigger value="templates">Templates</TabsTrigger>
					<TabsTrigger value="snippets">Snippets · {snippets.length}</TabsTrigger>
				</TabsList>
				<TabsContent value="templates" className="grid gap-8 pt-6">
					<section aria-labelledby="starters" className="grid gap-3">
						<div>
							<h2 id="starters" className="font-medium">
								Starters from Unicorn Email
							</h2>
							<p className="text-sm text-muted-foreground">
								Checked like any promotion. Using one makes your own copy.
							</p>
						</div>
						<ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
							{starters.map((s) => (
								<li key={s.id} className="grid gap-2">
									<Thumb source={s.source} name={s.name} className="aspect-[3/4]" />
									<div className="flex items-start gap-1">
										<div className="grid min-w-0 flex-1">
											<span className="truncate text-sm font-medium">{s.name}</span>
											<span className="text-xs text-muted-foreground">{s.goal}</span>
										</div>
										<ItemMenu
											name={s.name}
											items={['Start a promotion', 'Copy to your templates', 'Preview']}
										/>
									</div>
								</li>
							))}
						</ul>
					</section>
					<section aria-labelledby="yours" className="grid gap-3">
						<h2 id="yours" className="font-medium">
							Your templates
						</h2>
						<ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
							{yourTemplates.map((t) => (
								<li key={t.id} className="grid gap-2">
									<Thumb source={t.source} name={t.name} />
									<div className="flex items-center gap-1">
										<div className="grid min-w-0 flex-1">
											<span className="truncate text-sm font-medium">{t.name}</span>
											<span className="text-xs text-muted-foreground">
												Updated {t.updated} · used in {t.usedIn}
											</span>
										</div>
										<ItemMenu
											name={t.name}
											items={['Edit', 'Start a promotion', 'Duplicate', 'Delete']}
										/>
									</div>
								</li>
							))}
						</ul>
					</section>
				</TabsContent>
				<TabsContent value="snippets" className="grid gap-4 pt-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-sm text-muted-foreground">
							Pieces of HTML your promotions share. Inserting one copies it in.
						</p>
						<Button size="sm" variant="outline">
							<PlusIcon />
							New snippet
						</Button>
					</div>
					<ul className="grid gap-4 sm:grid-cols-2">
						{snippets.map((s) => (
							<li key={s.id} className="grid gap-2 rounded-lg border p-3">
								<Thumb source={{ html: s.html, css: s.css }} name={s.name} scale="half" />
								<div className="flex items-center gap-1">
									<div className="grid min-w-0 flex-1">
										<span className="truncate text-sm font-medium">{s.name}</span>
										<span className="text-xs text-muted-foreground">
											In {s.usedIn} drafts · updated {s.updated}
										</span>
									</div>
									<ItemMenu name={s.name} items={['Edit', 'Rename', 'Delete']} />
								</div>
							</li>
						))}
					</ul>
				</TabsContent>
			</Tabs>
		</StudioShell>
	);
}

function PromotionsWithDuplicate() {
	const [duplicating, setDuplicating] = useState<PastPromotion | null>(null);
	// Shown open for review, after mount so the dialog animates in.
	useEffect(() => {
		const frame = requestAnimationFrame(() => setDuplicating(pastPromotions[0]!));
		return () => cancelAnimationFrame(frame);
	}, []);
	return (
		<StudioShell title="Promotions">
			<ul className="mx-auto grid max-w-4xl divide-y p-4 lg:p-6">
				{pastPromotions.map((p) => (
					<li key={p.id} className="flex items-center gap-3 py-3">
						<Thumb source={p.source} name={p.title} className="w-24 shrink-0" />
						<div className="grid min-w-0 flex-1">
							<span className="truncate text-sm font-medium">{p.title}</span>
							<span className="text-xs text-muted-foreground">Published · sent {p.sentOn}</span>
						</div>
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.title}`} />
								}
							>
								<EllipsisIcon />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-48">
								<DropdownMenuItem>Preview</DropdownMenuItem>
								<DropdownMenuItem>Report</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setDuplicating(p)}>Duplicate</DropdownMenuItem>
								<DropdownMenuItem>Save as template</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</li>
				))}
			</ul>
			<Dialog open={duplicating !== null} onOpenChange={(open) => !open && setDuplicating(null)}>
				{duplicating ? <DuplicateDialog promotion={duplicating} /> : null}
			</Dialog>
		</StudioShell>
	);
}

function DuplicateDialog({ promotion }: { promotion: PastPromotion }) {
	const [name, setName] = useState(`Copy of ${promotion.title}`);
	return (
		<DialogContent className="sm:max-w-md">
			<DialogHeader>
				<DialogTitle>Duplicate “{promotion.title}”</DialogTitle>
				<DialogDescription>
					A new draft with the same design, to change and publish on its own.
				</DialogDescription>
			</DialogHeader>
			<div className="grid gap-4">
				<div className="grid gap-1.5">
					<Label htmlFor="copy-name">Name</Label>
					<Input id="copy-name" value={name} onChange={(e) => setName(e.target.value)} />
				</div>
				<div className="flex items-center justify-between gap-3">
					<Label htmlFor="keep-subject" className="font-normal">
						Keep the subject and preview text
					</Label>
					<Switch id="keep-subject" defaultChecked />
				</div>
				<p className="text-xs text-muted-foreground">
					Its history, reports and who received it stay with the original.
				</p>
			</div>
			<DialogFooter>
				<Button>Duplicate</Button>
			</DialogFooter>
		</DialogContent>
	);
}

function EditorWithPanel() {
	const editor = useEditor();
	const [open, setOpen] = useState(true);
	const [query, setQuery] = useState('');
	const shown = snippets.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));
	return (
		<EditorFrame
			editor={editor}
			actions={
				open ? null : (
					<Button
						variant="outline"
						size="sm"
						className="rounded-full"
						onClick={() => setOpen(true)}
					>
						<PuzzleIcon />
						Snippets
					</Button>
				)
			}
			side={
				open ? (
					<aside
						aria-label="Snippets"
						className="m-2 me-0 flex w-72 shrink-0 flex-col gap-3 overflow-hidden rounded-2xl border bg-background p-3"
					>
						<div className="flex items-center gap-2">
							<h2 className="flex-1 text-sm font-medium">Snippets</h2>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Close snippets"
								onClick={() => setOpen(false)}
							>
								<XIcon />
							</Button>
						</div>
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
						<ul className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto">
							{shown.map((s) => (
								<li key={s.id} className="grid gap-1.5 rounded-lg border p-2">
									<Thumb source={{ html: s.html, css: s.css }} name={s.name} scale="half" />
									<div className="flex items-center gap-2">
										<span className="min-w-0 flex-1 truncate text-sm">{s.name}</span>
										<Button size="xs" variant="secondary" onClick={() => withSnippet(editor, s)}>
											Insert
										</Button>
									</div>
								</li>
							))}
						</ul>
						<p className="text-xs text-muted-foreground">
							Insert adds a copy at the end of the HTML. Manage snippets on the Templates page.
						</p>
					</aside>
				) : null
			}
		/>
	);
}

'use client';

// New promotion (issue 70, design 22: option 1's picker). One full page for everything a
// promotion can start from: Unicorn Email's starters by goal, the publisher's templates, and
// their past promotions. Pick one, name the promotion, and the editor opens on its own copy
// (`templates.start`). Start blank is in the corner. `?template=<id>` opens on one of the
// publisher's templates, from the gallery's "Use in a promotion".
import { useMutation, useQuery } from 'convex/react';
import { CheckIcon, PlusIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { starterGoals, starters, type StarterGoal } from '@/convex/lib/starters';
import { maxNameLength, maxPastPromotions } from '@/convex/lib/templateLimits';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { editorHref, studioHref } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { TemplateThumb } from './lists/template-thumb';
import { useStudioPublisher } from './lists/use-studio-publisher';

type Source = 'starters' | 'yours' | 'past';

type From =
	| { kind: 'blank' }
	| { kind: 'starter'; starterId: string }
	| { kind: 'template'; templateId: Id<'templates'> }
	| { kind: 'promotion'; promotionId: Id<'promotions'> };

type Card = { key: string; name: string; line: string; html: string; css: string; from: From };

const dateFormat = new Intl.DateTimeFormat('en', {
	month: 'short',
	day: 'numeric',
	year: 'numeric'
});

export function NewPromotionPage() {
	const router = useRouter();
	const params = useSearchParams();
	const publisher = useStudioPublisher();
	const args = publisher ? { publisherId: publisher._id } : 'skip';
	const gallery = useQuery(api.templates.gallery, args);
	const past = useQuery(api.templates.pastPromotions, args);
	const start = useMutation(api.templates.start);

	const fromTemplate = params.get('template');
	const [source, setSource] = useState<Source>(fromTemplate ? 'yours' : 'starters');
	const [goal, setGoal] = useState<StarterGoal | 'all'>('all');
	const [picked, setPicked] = useState<Card | null>(null);
	const [title, setTitle] = useState('');
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const cards: Card[] | undefined =
		source === 'starters'
			? starters
					.filter((s) => goal === 'all' || s.goal === goal)
					.map((s) => ({
						key: `starter:${s.id}`,
						name: s.name,
						line: `${s.goal} · ${s.blurb}`,
						html: s.html,
						css: s.css,
						from: { kind: 'starter', starterId: s.id }
					}))
			: source === 'yours'
				? gallery?.map((t) => ({
						key: `template:${t._id}`,
						name: t.name,
						line: `Used in ${t.usedIn} ${t.usedIn === 1 ? 'promotion' : 'promotions'}`,
						html: t.html,
						css: t.css,
						from: { kind: 'template', templateId: t._id }
					}))
				: past?.map((p) => ({
						key: `promotion:${p._id}`,
						name: p.title,
						line: `Published ${dateFormat.format(p.publishedAt)} · starts a copy`,
						html: p.html,
						css: p.css,
						from: { kind: 'promotion', promotionId: p._id }
					}));

	// The gallery's "Use in a promotion" arrives with one of the templates already chosen.
	const preselected =
		picked ??
		(source === 'yours' && fromTemplate
			? cards?.find((c) => c.key === `template:${fromTemplate}`)
			: null) ??
		null;

	const begin = async (from: From, name: string) => {
		if (!publisher || pending) return;
		setPending(true);
		setError(null);
		try {
			const started = await start({ publisherId: publisher._id, title: name, from });
			router.push(editorHref(started.templateId));
		} catch (cause) {
			console.error('Could not start the promotion', cause);
			setError(
				rateLimitRefusal(cause) ?? 'Couldn’t start it. Check your connection and try again.'
			);
			setPending(false);
		}
	};

	const empty =
		source === 'yours'
			? 'No templates yet. Make one in Templates, or start from a starter.'
			: 'Nothing published yet. Promotions you publish appear here, to start a copy from.';

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="flex items-center gap-2 border-b px-4 py-3 md:px-6">
				<h1 className="flex-1 text-lg font-semibold">Start a promotion</h1>
				<Button
					variant="ghost"
					size="sm"
					disabled={pending || !title.trim()}
					title={title.trim() ? undefined : 'Name the promotion first'}
					onClick={() => void begin({ kind: 'blank' }, title)}
				>
					<PlusIcon />
					Start blank
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Close"
					nativeButton={false}
					render={<Link href={studioHref} />}
				>
					<XIcon />
				</Button>
			</header>
			<div className="grid gap-4 px-4 pt-4 md:px-6">
				<Tabs
					value={source}
					onValueChange={(value) => {
						setSource(value as Source);
						setPicked(null);
					}}
				>
					<TabsList>
						<TabsTrigger value="starters">Starters</TabsTrigger>
						<TabsTrigger value="yours">
							Your templates{gallery ? ` · ${gallery.length}` : ''}
						</TabsTrigger>
						<TabsTrigger value="past">Past promotions{past ? ` · ${past.length}` : ''}</TabsTrigger>
					</TabsList>
				</Tabs>
				{source === 'past' && past && past.length >= maxPastPromotions ? (
					<p className="text-sm text-muted-foreground">
						Your {maxPastPromotions} most recent published promotions.
					</p>
				) : null}
				{source === 'starters' ? (
					<>
						<ToggleGroup
							size="sm"
							variant="outline"
							value={[goal]}
							onValueChange={(value) => setGoal((value[0] as StarterGoal | undefined) ?? 'all')}
							aria-label="Goal"
							className="flex-wrap"
						>
							<ToggleGroupItem value="all">All</ToggleGroupItem>
							{starterGoals.map((g) => (
								<ToggleGroupItem key={g} value={g}>
									{g}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
						<p className="text-sm text-muted-foreground">
							Made by Unicorn Email and checked like any promotion. Your copy is yours to change.
						</p>
					</>
				) : null}
			</div>
			{cards === undefined ? (
				<div className="grid gap-4 p-4 sm:grid-cols-2 md:px-6 lg:grid-cols-3" aria-busy="true">
					{[0, 1, 2].map((i) => (
						<Skeleton key={i} className="aspect-4/3" />
					))}
				</div>
			) : cards.length === 0 ? (
				<p className="p-4 text-sm text-muted-foreground md:px-6">{empty}</p>
			) : (
				<ul
					aria-label="Start from"
					className="grid flex-1 content-start gap-4 p-4 pb-32 sm:grid-cols-2 md:px-6 lg:grid-cols-3"
				>
					{cards.map((card) => {
						const selected = preselected?.key === card.key;
						return (
							<li key={card.key}>
								<button
									type="button"
									aria-pressed={selected}
									onClick={() => {
										setPicked(card);
										if (!title && card.from.kind === 'promotion') setTitle(`${card.name} (again)`);
									}}
									className={cn(
										'grid w-full gap-2 rounded-lg p-2 text-start outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50',
										selected && 'bg-accent ring-2 ring-primary'
									)}
								>
									<TemplateThumb source={card} name={card.name} />
									<span className="flex items-start gap-2">
										<span className="grid min-w-0 flex-1">
											<span className="truncate text-sm font-medium">{card.name}</span>
											<span className="line-clamp-2 text-xs text-muted-foreground">
												{card.line}
											</span>
										</span>
										{selected ? <CheckIcon className="size-4 shrink-0 text-primary" /> : null}
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			)}
			<footer className="sticky bottom-0 mt-auto border-t bg-background px-4 py-3 md:px-6">
				<form
					className="mx-auto flex max-w-4xl flex-wrap items-end gap-3"
					onSubmit={(event) => {
						event.preventDefault();
						if (preselected && title.trim()) void begin(preselected.from, title);
					}}
				>
					<div className="grid min-w-56 flex-1 gap-1.5">
						<Label htmlFor="promotion-title">Promotion name</Label>
						<Input
							id="promotion-title"
							required
							maxLength={maxNameLength}
							placeholder="e.g. Holiday gift guide"
							value={title}
							onChange={(e) => setTitle(e.target.value)}
						/>
					</div>
					<p className="text-sm text-muted-foreground max-sm:basis-full" aria-live="polite">
						{preselected ? (
							<>
								From <span className="font-medium text-foreground">{preselected.name}</span>
							</>
						) : (
							'Pick something to start from'
						)}
					</p>
					<Button type="submit" disabled={pending || !preselected || !title.trim()}>
						Start promotion
					</Button>
				</form>
				{error ? (
					<p role="alert" className="mx-auto mt-2 max-w-4xl text-sm text-destructive">
						{error}
					</p>
				) : null}
			</footer>
		</div>
	);
}

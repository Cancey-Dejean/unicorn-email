'use client';

// The Publish panel from the chosen editor design (07, option 4) with its prepublish checks
// (issue 47): one Checks row with a count, opened by Review checks, and Continue, which stays
// disabled while anything must be fixed or the draft isn't saved. Subject, preheader and what
// Continue leads to (audience, schedule) come with publishing in Phase 5 (design 08).
import { useQuery } from 'convex/react';
import {
	ChevronRightIcon,
	CircleCheckIcon,
	OctagonXIcon,
	TriangleAlertIcon,
	type LucideIcon
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import {
	countChecks,
	prepublishChecks,
	type Check,
	type CheckLevel,
	type CheckPlace
} from '@/convex/lib/checks';
import { usesTailwind } from '@/convex/lib/tailwind';
import { assetOrigin } from '@/lib/studio';
import { languageName } from '@/lib/template-source';
import { cn } from '@/lib/utils';
import type { LivePreview } from './use-live-preview';
import type { TemplateEditor } from './use-template-editor';

const levelInfo: Record<CheckLevel, { label: string; icon: LucideIcon; className: string }> = {
	blocking: { label: 'Must fix', icon: OctagonXIcon, className: 'text-destructive' },
	warning: {
		label: 'Worth fixing',
		icon: TriangleAlertIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	pass: {
		label: 'Passed',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	}
};
const levelOrder: CheckLevel[] = ['blocking', 'warning', 'pass'];

/** How many places to list under one check before "and n more". */
const shownPlaces = 5;

function placeLabel(place: CheckPlace) {
	const where = `${languageName[place.language]}${place.line ? ` line ${place.line}` : ''}`;
	return `Go to ${where}: ${place.what}`;
}

function ChecksList({ checks, onGoTo }: { checks: Check[]; onGoTo: (place: CheckPlace) => void }) {
	return (
		<div className="space-y-4">
			{levelOrder.map((level) => {
				const info = levelInfo[level];
				const items = checks.filter((c) => c.level === level);
				return (
					<section key={level} aria-label={info.label}>
						<h3 className={cn('flex items-center gap-1.5 text-sm font-medium', info.className)}>
							<info.icon className="size-4" />
							{info.label}
							<span className="text-muted-foreground">{items.length}</span>
						</h3>
						<ul className="mt-1.5 space-y-2">
							{items.length === 0 ? <li className="text-sm text-muted-foreground">None.</li> : null}
							{items.map((check) => (
								<li key={check.id} className="text-sm">
									<p className="font-medium">{check.title}</p>
									<p className="text-muted-foreground">{check.detail}</p>
									{check.places.length ? (
										<ul className="mt-1 space-y-0.5">
											{check.places.slice(0, shownPlaces).map((place, index) => (
												<li key={index}>
													<Button
														variant="link"
														size="sm"
														className="h-auto max-w-full justify-start truncate p-0 text-xs"
														disabled={place.from === null}
														onClick={() => onGoTo(place)}
													>
														{placeLabel(place)}
													</Button>
												</li>
											))}
											{check.places.length > shownPlaces ? (
												<li className="text-xs text-muted-foreground">
													and {check.places.length - shownPlaces} more
												</li>
											) : null}
										</ul>
									) : null}
								</li>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

export function PublishPanel({
	editor,
	tailwind,
	publisherId,
	onGoTo
}: {
	editor: TemplateEditor;
	tailwind: LivePreview['tailwind'];
	publisherId: Id<'publishers'>;
	/** Selects a check's place in the code. */
	onGoTo: (place: CheckPlace) => void;
}) {
	const [open, setOpen] = useState(false);
	const [checksOpen, setChecksOpen] = useState(false);
	// A Go to waits for the panel to finish closing, so the code can take focus.
	const goingTo = useRef<CheckPlace | null>(null);
	const assets = useQuery(api.assets.list, open ? { publisherId } : 'skip');
	const draft = editor.draft;

	// Checks need the publisher's images, and Tailwind's result for the CSS as it is now.
	const tailwindPending = draft !== null && usesTailwind(draft.css) && tailwind.css !== draft.css;
	const checks =
		open && draft && assets && !tailwindPending
			? prepublishChecks({
					html: draft.html,
					css: draft.css,
					compiledCss: tailwind.compiled,
					tailwindProblems: tailwind.problems,
					assets: { origin: assetOrigin, ids: new Set(assets.map((a) => a._id)) }
				})
			: null;
	const count = checks ? countChecks(checks) : null;
	const saved = editor.status.kind === 'saved';

	const badge = !count
		? { text: 'Checking…', variant: 'secondary' as const }
		: count.blocking
			? { text: `${count.blocking} to fix`, variant: 'destructive' as const }
			: count.warning
				? {
						text: `${count.warning} ${count.warning === 1 ? 'warning' : 'warnings'}`,
						variant: 'secondary' as const
					}
				: { text: 'All passed', variant: 'secondary' as const };

	const why = !count
		? 'Checking…'
		: count.blocking
			? 'Fix what’s marked Must fix to continue.'
			: !saved
				? 'Continue once your changes are saved.'
				: 'Choosing who gets it and when comes with publishing, next.';

	return (
		<Popover
			open={open}
			onOpenChange={setOpen}
			onOpenChangeComplete={(isOpen) => {
				if (isOpen || !goingTo.current) return;
				onGoTo(goingTo.current);
				goingTo.current = null;
			}}
		>
			<PopoverTrigger render={<Button size="sm" />}>Publish</PopoverTrigger>
			<PopoverContent
				align="end"
				sideOffset={8}
				className="w-96 max-w-[calc(100vw-1rem)] p-0"
				// After a Go to, focus goes to the code rather than back to Publish.
				finalFocus={() => goingTo.current === null}
			>
				<div className="p-4">
					<h2 className="text-base font-semibold">Publish this promotion</h2>
				</div>
				<div className="border-t">
					<button
						type="button"
						className="flex w-full items-center gap-2 px-4 py-3 text-start text-sm font-medium outline-none hover:bg-accent/60 focus-visible:bg-accent/60"
						aria-expanded={checksOpen}
						onClick={() => setChecksOpen(!checksOpen)}
					>
						Checks
						<Badge variant={badge.variant} className="ms-auto">
							{badge.text}
						</Badge>
						<ChevronRightIcon
							className={cn(
								'size-4 text-muted-foreground motion-safe:transition-transform rtl:rotate-180',
								checksOpen && 'rotate-90 rtl:rotate-90'
							)}
						/>
					</button>
					{checksOpen && checks ? (
						<div className="max-h-72 overflow-y-auto border-t px-4 py-3">
							<ChecksList
								checks={checks}
								onGoTo={(place) => {
									goingTo.current = place;
									setOpen(false);
								}}
							/>
						</div>
					) : null}
				</div>
				<div className="grid gap-2 border-t p-4">
					<div className="grid grid-cols-2 gap-2">
						<Button variant="secondary" onClick={() => setChecksOpen(true)}>
							Review checks
						</Button>
						<Button disabled aria-describedby="publish-why">
							Continue
						</Button>
					</div>
					<p id="publish-why" className="text-xs text-muted-foreground">
						{why}
					</p>
				</div>
			</PopoverContent>
		</Popover>
	);
}

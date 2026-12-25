'use client';

// 37 Updating a published promotion · Option 3: Compare, then update
//
// Review changes opens what followers have beside the new version. The brand can say what changed
// in a few words, which readers see, and then updates or sends again. Every version stays in a
// list, and an older one can be put back. It is the safest and the most open with readers, but
// the most work for a small typo, and the largest to build.
//
// Mobbin references (researched through the Mobbin MCP):
// - Semrush — https://mobbin.com/screens/ed82aafc-c4dc-442d-87fc-359f7347f940
//   Taken: the original and the new version side by side, with one button to go on with the new.
// - Framer — https://mobbin.com/screens/6074cf77-b523-4ee5-8046-c7f108612cf6
//   Taken: every version in a list with who made it and when, and a mark on the live one.
// - Fibery — https://mobbin.com/screens/714aa790-1b39-4ef7-ab48-9402ebeb7aea
//   Taken: putting an older version back from the same list.
import { ChevronLeftIcon, HistoryIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Badge } from '@/components/ui/badge';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
import { Editor, Held, Outcome } from './parts/editor';
import { PromotionsPage } from './parts/promotions-page';
import { Reader } from './parts/reader';
import { asSent, audience, corrected, sentOn, updatedOn, views, type View } from './parts/story';

const sides = [
	{ value: 'old', label: 'Followers have', promotion: asSent },
	{ value: 'new', label: 'New version', promotion: corrected }
] as const;
type Side = (typeof sides)[number]['value'];

function Compare({
	note,
	onNote,
	onBack,
	onUpdate,
	onAgain
}: {
	note: string;
	onNote: (note: string) => void;
	onBack: () => void;
	onUpdate: () => void;
	onAgain: () => void;
}) {
	/** On a phone there is room for one at a time. */
	const [side, setSide] = useState<Side>('new');
	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 px-3 py-2">
				<Button variant="ghost" size="icon-sm" aria-label="Back to the editor" onClick={onBack}>
					<ChevronLeftIcon className="rtl:rotate-180" />
				</Button>
				<h1 className="text-sm font-medium">Review changes</h1>
				<div className="ms-auto flex gap-2">
					<Button size="sm" variant="outline" onClick={onAgain}>
						Send again…
					</Button>
					<Button size="sm" onClick={onUpdate}>
						Update
					</Button>
				</div>
			</header>
			<div className="grid gap-1.5 border-y bg-background px-4 py-3">
				<Label htmlFor="what-changed">What changed? Readers see this. Optional.</Label>
				<Input
					id="what-changed"
					className="max-w-xl"
					maxLength={80}
					value={note}
					onChange={(event) => onNote(event.target.value)}
				/>
				<p className="text-xs text-muted-foreground">
					Update changes it for {audience} followers without notifying them. The subject and
					preheader stay as sent.
				</p>
			</div>
			<ToggleGroup
				variant="outline"
				size="sm"
				className="mx-auto mt-2 md:hidden"
				aria-label="Version"
				value={[side]}
				onValueChange={(next) => next[0] && setSide(next[0] as Side)}
			>
				{sides.map(({ value, label }) => (
					<ToggleGroupItem key={value} value={value}>
						{label}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			<main className="grid min-h-0 flex-1 gap-2 p-2 md:grid-cols-2">
				{sides.map(({ value, label, promotion }) => (
					<section
						key={value}
						aria-label={label}
						className={cn('flex min-h-0 flex-col gap-1', side !== value && 'max-md:hidden')}
					>
						<h2 className="px-1 text-xs font-medium text-muted-foreground max-md:hidden">
							{label}
							{value === 'old' ? `, sent ${sentOn}` : null}
						</h2>
						<div className="min-h-0 flex-1 overflow-hidden rounded-xl border bg-background">
							<PromotionFrame promotion={promotion} title={`${label}: ${promotion.title}`} />
						</div>
					</section>
				))}
			</main>
		</div>
	);
}

export default function CompareThenUpdate() {
	const [view, setView] = useState<View>('editor');
	const [step, setStep] = useState<'edit' | 'compare' | 'again'>('compare');
	const [note, setNote] = useState('There are six new pieces, not sixteen.');
	const [updated, setUpdated] = useState(false);
	const [history, setHistory] = useState(false);
	const show = (to: View) => {
		setHistory(false);
		if (to === 'editor') {
			setStep('compare');
			setUpdated(false);
		}
		setView(to);
	};
	const versions = [
		...(updated ? [{ id: 'new', label: `Updated ${updatedOn}`, by: 'Sam', note }] : []),
		{ id: 'sent', label: `Sent ${sentOn}`, by: 'Jordan', note: `To ${audience} followers` }
	];
	return (
		<>
			<Controls value={view} onChange={show} views={views} />
			{view === 'reader' ? (
				<Reader
					note={
						<p className="border-b bg-muted/40 px-5 py-2 text-sm">
							<span className="font-medium">Updated {updatedOn}</span>
							{note.trim() ? <span className="text-muted-foreground"> · {note}</span> : null}
						</p>
					}
				/>
			) : null}
			{view === 'held' ? <Held onBack={() => show('editor')} /> : null}
			{view === 'promotions' ? (
				<PromotionsPage
					when={updated ? `Updated ${updatedOn}` : undefined}
					note={
						updated ? null : (
							<span className="text-amber-700 dark:text-amber-400">Changes to review</span>
						)
					}
					actions={
						<>
							<Button size="sm" variant="outline" onClick={() => show('editor')}>
								{updated ? 'Edit' : 'Review'}
							</Button>
							<Button
								size="icon-sm"
								variant="ghost"
								aria-label={`Versions of ${corrected.title}`}
								onClick={() => setHistory(true)}
							>
								<HistoryIcon />
							</Button>
						</>
					}
				>
					<Sheet open={history} onOpenChange={setHistory}>
						<SheetContent>
							<SheetHeader>
								<SheetTitle>Versions</SheetTitle>
								<SheetDescription>{corrected.title}</SheetDescription>
							</SheetHeader>
							<ul className="grid gap-2 px-4">
								{versions.map((version, i) => (
									<li key={version.id} className="grid gap-1 rounded-lg border p-3 text-sm">
										<span className="flex items-center justify-between gap-2 font-medium">
											{version.label}
											{i === 0 ? <Badge variant="secondary">Followers have this</Badge> : null}
										</span>
										<span className="text-muted-foreground">
											{version.by}
											{version.note.trim() ? ` · ${version.note}` : null}
										</span>
										{i > 0 ? (
											<Button
												size="sm"
												variant="outline"
												className="mt-1 justify-self-start"
												onClick={() => setUpdated(false)}
											>
												Put this one back
											</Button>
										) : null}
									</li>
								))}
							</ul>
						</SheetContent>
					</Sheet>
				</PromotionsPage>
			) : null}
			{view === 'editor' && step === 'compare' ? (
				<Compare
					note={note}
					onNote={setNote}
					onBack={() => setStep('edit')}
					onUpdate={() => {
						setUpdated(true);
						setStep('edit');
					}}
					onAgain={() => setStep('again')}
				/>
			) : null}
			{view === 'editor' && step !== 'compare' ? (
				<Editor
					onBack={() => setView('promotions')}
					actions={
						<Button size="sm" disabled={updated} onClick={() => setStep('compare')}>
							{updated ? 'Up to date' : 'Review changes'}
						</Button>
					}
				>
					{step === 'again' ? (
						<Outcome>The usual steps follow here: who it’s for, when, and a last check.</Outcome>
					) : updated ? (
						<Outcome>
							<span>Updated for {audience} followers. Nobody was notified.</span>
							<Button size="sm" variant="outline" onClick={() => setView('reader')}>
								See it as a reader
							</Button>
						</Outcome>
					) : null}
				</Editor>
			) : null}
		</>
	);
}

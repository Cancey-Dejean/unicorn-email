'use client';

// 37 Updating a published promotion · Option 1: Choose in the Publish panel
//
// The Publish button stays where it is. Once the promotion has gone out and been changed, its
// panel asks one question: update the copy people have, or send a new one. Both choices say what
// followers will notice before anything is pressed, so it is the hardest to get wrong. It costs
// one more click than a button that updates at once.
//
// Mobbin references (researched through the Mobbin MCP):
// - Kajabi — https://mobbin.com/screens/5a66e666-c332-4373-9e2d-47095450d82a
//   Taken: publishing the page and emailing people shown as two separate things in one panel.
// - Patreon — https://mobbin.com/screens/d6421ccb-7327-464b-b4ec-3d9d7e11d2ad
//   Taken: whether people are notified is its own choice, with a line on what it does.
// - Quartz — https://mobbin.com/screens/d7627781-a783-4ce6-bd9e-f13eceec14c6
//   Taken: the reader’s “Updated” date as quiet text in the line under the title.
import { useState } from 'react';
import { StatusBadge } from '@/components/studio/lists/status-badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { Editor, Held, Outcome } from './parts/editor';
import { PromotionsPage } from './parts/promotions-page';
import { Reader } from './parts/reader';
import { audience, corrected, sentOn, updatedOn, views, type View } from './parts/story';

const ways = [
	{
		value: 'update',
		title: 'Update the one they have',
		text: 'It changes in every inbox. Nobody is notified, and read stays read.',
		action: 'Update'
	},
	{
		value: 'again',
		title: 'Send it again',
		text: 'A new, unread copy arrives and people are notified. It counts as a send.',
		action: 'Continue'
	}
] as const;
type Way = (typeof ways)[number]['value'];

export default function ChooseInThePanel() {
	const [view, setView] = useState<View>('editor');
	const [way, setWay] = useState<Way>('update');
	const [open, setOpen] = useState(true);
	const [done, setDone] = useState<Way | null>(null);
	const updated = done === 'update';
	const show = (to: View) => {
		if (to === 'editor') {
			setDone(null);
			setOpen(true);
		}
		setView(to);
	};
	const chosen = ways.find(({ value }) => value === way) ?? ways[0];
	return (
		<>
			<Controls value={view} onChange={show} views={views} />
			{view === 'reader' ? <Reader when={`${sentOn} · Updated ${updatedOn}`} /> : null}
			{view === 'held' ? <Held onBack={() => show('editor')} /> : null}
			{view === 'promotions' ? (
				<PromotionsPage
					when={updated ? `Updated ${updatedOn}` : undefined}
					note={
						updated ? null : (
							<span className="text-amber-700 dark:text-amber-400">
								Changed since. Followers have the old version.
							</span>
						)
					}
					actions={
						<Button
							size="sm"
							variant="outline"
							aria-label={`Edit ${corrected.title}`}
							onClick={() => show('editor')}
						>
							Edit
						</Button>
					}
				/>
			) : null}
			{view === 'editor' ? (
				<Editor
					onBack={() => setView('promotions')}
					actions={
						<Popover open={open} onOpenChange={setOpen}>
							<PopoverTrigger render={<Button size="sm" disabled={done !== null} />}>
								Publish
							</PopoverTrigger>
							<PopoverContent
								align="end"
								sideOffset={8}
								className="grid max-h-[calc(100svh-9rem)] w-96 max-w-[calc(100vw-1rem)] grid-cols-1 gap-4 overflow-y-auto"
							>
								<div className="grid justify-items-start gap-2">
									<StatusBadge status="published" />
									<PopoverTitle className="text-base font-semibold">
										You’ve changed this promotion
									</PopoverTitle>
									<p className="text-sm text-muted-foreground">
										{audience} followers got it on {sentOn}, without these changes.
									</p>
								</div>
								<fieldset className="grid gap-2">
									<legend className="sr-only">What to do with the changes</legend>
									{ways.map(({ value, title, text }) => (
										<label
											key={value}
											className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
										>
											<input
												type="radio"
												name="way"
												className="row-span-2 mt-0.5 size-4 accent-primary outline-none"
												checked={way === value}
												onChange={() => setWay(value)}
											/>
											<span className="font-medium">{title}</span>
											<span className="text-muted-foreground">{text}</span>
										</label>
									))}
								</fieldset>
								{way === 'update' ? (
									<p className="text-xs text-muted-foreground">
										The subject and preheader stay as sent. To change them, send it again.
									</p>
								) : null}
								<Button
									onClick={() => {
										setOpen(false);
										setDone(way);
									}}
								>
									{chosen.action}
								</Button>
							</PopoverContent>
						</Popover>
					}
				>
					{done ? (
						<Outcome>
							<span>
								{updated
									? `Updated for ${audience} followers. Nobody was notified.`
									: 'The usual steps follow here: who it’s for, when, and a last check.'}
							</span>
							<Button
								size="sm"
								variant="outline"
								onClick={() => (updated ? setView('reader') : show('editor'))}
							>
								{updated ? 'See it as a reader' : 'Back'}
							</Button>
						</Outcome>
					) : null}
				</Editor>
			) : null}
		</>
	);
}

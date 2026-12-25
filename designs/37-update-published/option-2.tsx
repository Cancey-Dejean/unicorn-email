'use client';

// 37 Updating a published promotion · Option 2: One Update button
//
// Once a promotion has gone out, Publish becomes Update, and pressing it is all there is to do.
// Sending again sits in the menu beside it. The same button is on the Promotions page, so a fix
// never needs the editor twice. It is the quickest, but nothing asks first: an unfinished change
// can go live with one press, which is why Undo stays until the page is left.
//
// Mobbin references (researched through the Mobbin MCP):
// - Webflow — https://mobbin.com/screens/ae2d9c22-341d-43cb-858c-b2e4eb994ab1
//   Taken: Publish with an arrow beside it, and when it last went live shown right there.
// - Craft — https://mobbin.com/screens/2c228896-7447-4b0b-ab65-4422d47febbd
//   Taken: the button itself says it is live, and a short message confirms the update.
// - Superhuman Docs — https://mobbin.com/screens/bfed088b-0f64-4644-8546-ed91586e5326
//   Taken: the reader’s note as its own line above the text, with who changed it and when.
import { ChevronDownIcon, EllipsisIcon, RefreshCwIcon, SendIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { Editor, Held, Outcome } from './parts/editor';
import { PromotionsPage } from './parts/promotions-page';
import { Reader } from './parts/reader';
import { audience, corrected, sentOn, updatedOn, views, type View } from './parts/story';

export default function OneUpdateButton() {
	const [view, setView] = useState<View>('editor');
	const [updated, setUpdated] = useState(false);
	const [again, setAgain] = useState(false);
	const show = (to: View) => {
		setAgain(false);
		setView(to);
	};
	const update = () => {
		setAgain(false);
		setUpdated(true);
	};
	const sendAgain = () => {
		setView('editor');
		setAgain(true);
	};
	const outcome = again ? (
		<Outcome>
			<span>The usual steps follow here: who it’s for, when, and a last check.</span>
			<Button size="sm" variant="outline" onClick={() => setAgain(false)}>
				Back
			</Button>
		</Outcome>
	) : updated ? (
		<Outcome>
			<span>Updated for {audience} followers. Nobody was notified.</span>
			<Button size="sm" variant="outline" onClick={() => setUpdated(false)}>
				Undo
			</Button>
		</Outcome>
	) : (
		<p className="mx-auto w-full max-w-3xl px-2 text-center text-sm text-muted-foreground">
			Followers have the version from {sentOn}. Update changes all but the subject and preheader.
		</p>
	);
	return (
		<>
			<Controls value={view} onChange={show} views={views} />
			{view === 'reader' ? (
				<Reader
					note={
						<p className="flex items-center gap-2 border-b bg-muted/40 px-5 py-2 text-xs text-muted-foreground">
							<RefreshCwIcon aria-hidden className="size-3.5 shrink-0" />
							Updated by {corrected.publisher.name} on {updatedOn}
						</p>
					}
				/>
			) : null}
			{view === 'held' ? <Held onBack={() => show('editor')} /> : null}
			{view === 'promotions' ? (
				<PromotionsPage
					when={updated ? `Updated ${updatedOn}` : undefined}
					note={
						updated ? (
							<output className="text-muted-foreground">
								Updated for {audience} followers.{' '}
								<button
									type="button"
									className="font-medium text-foreground underline underline-offset-4"
									onClick={() => setUpdated(false)}
								>
									Undo
								</button>
							</output>
						) : (
							<span className="text-amber-700 dark:text-amber-400">Changes not live</span>
						)
					}
					actions={
						<>
							{updated ? (
								<Button size="sm" variant="outline" onClick={() => show('editor')}>
									Edit
								</Button>
							) : (
								<Button size="sm" aria-label={`Update ${corrected.title}`} onClick={update}>
									Update
								</Button>
							)}
							<DropdownMenu>
								<DropdownMenuTrigger
									render={
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={`Actions for ${corrected.title}`}
										/>
									}
								>
									<EllipsisIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-44">
									<DropdownMenuItem onClick={() => show('editor')}>Edit</DropdownMenuItem>
									<DropdownMenuItem onClick={() => show('reader')}>Preview</DropdownMenuItem>
									<DropdownMenuItem onClick={sendAgain}>Send again…</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</>
					}
				/>
			) : null}
			{view === 'editor' ? (
				<Editor
					onBack={() => show('promotions')}
					actions={
						<div className="flex gap-px">
							<Button
								size="sm"
								className="rounded-e-none"
								disabled={updated || again}
								onClick={update}
							>
								{updated ? 'Up to date' : 'Update'}
							</Button>
							<DropdownMenu>
								<DropdownMenuTrigger
									render={
										<Button
											size="icon-sm"
											className="rounded-s-none"
											aria-label="More ways to publish"
										/>
									}
								>
									<ChevronDownIcon />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-72">
									<DropdownMenuItem className="items-start" onClick={() => setAgain(true)}>
										<SendIcon className="mt-0.5" />
										<span className="grid gap-0.5">
											<span>Send again…</span>
											<span className="text-xs text-muted-foreground">
												A new, unread copy. People are notified, and it counts as a send.
											</span>
										</span>
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					}
				>
					{outcome}
				</Editor>
			) : null}
		</>
	);
}

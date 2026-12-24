'use client';

// The studio editor (07) with its Publish panel (08) open at a new step, "Who is it for?", which
// comes before "When should it go out?". Every option fills in the step its own way; the count,
// the note on what the count is, and the confirmation are the same.
import { ChevronLeftIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { promotions } from '@/designs/mock/data';
import { countLabel, minimumGroup } from './audience';

const promotion = promotions.autumnTable;

export function SendPanel({
	children,
	count,
	who,
	note,
	problem
}: {
	children: React.ReactNode;
	/** How many will get it. */
	count: number;
	/** Who they are, for the confirmation: "followers who chose Dining". */
	who: string;
	/** What the count includes. */
	note: string;
	/** Why Continue is off, when it is. */
	problem?: string | null;
}) {
	const [open, setOpen] = useState(true);
	const [confirming, setConfirming] = useState(false);
	const tooFew = count < minimumGroup;
	const why =
		problem ??
		(tooFew
			? `A group needs at least ${minimumGroup} people, so nobody can be singled out.`
			: null);
	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="flex h-14 shrink-0 items-center gap-2 px-3">
				<Button variant="ghost" size="icon-sm" aria-label="Back to promotions">
					<ChevronLeftIcon className="rtl:rotate-180" />
				</Button>
				<h1 className="min-w-0 truncate text-sm font-medium">{promotion.title}</h1>
				<div className="ms-auto">
					<Popover open={open} onOpenChange={setOpen}>
						<PopoverTrigger render={<Button size="sm" />}>Publish</PopoverTrigger>
						<PopoverContent
							align="end"
							sideOffset={8}
							className="grid max-h-[calc(100svh-9rem)] w-96 max-w-[calc(100vw-1rem)] gap-4 overflow-y-auto"
						>
							{confirming ? (
								<>
									<h2 className="text-base font-semibold">Publish now?</h2>
									<div className="grid gap-2 text-sm">
										<p>
											This starts delivering straight away to{' '}
											<span className="font-medium tabular-nums">{countLabel(count)}</span> {who}.
										</p>
										<p className="text-muted-foreground">
											A copy that has been delivered cannot be changed or taken back.
										</p>
									</div>
									<div className="grid grid-cols-2 gap-2">
										<Button variant="secondary" onClick={() => setConfirming(false)}>
											Back
										</Button>
										<Button onClick={() => setOpen(false)}>Publish now</Button>
									</div>
								</>
							) : (
								<>
									<h2 className="text-base font-semibold">Who is it for?</h2>
									{children}
									<div className="flex items-start gap-3 border-t pt-4 text-sm">
										<UsersIcon
											aria-hidden
											className="mt-0.5 size-4 shrink-0 text-muted-foreground"
										/>
										<p aria-live="polite">
											{problem ? (
												<span className="font-medium">Nobody yet</span>
											) : (
												<>
													<span className="font-medium tabular-nums">{countLabel(count)}</span>{' '}
													{who}
												</>
											)}
											<span className="block text-muted-foreground">{note}</span>
										</p>
									</div>
									<div className="grid gap-2">
										<Button
											disabled={why !== null}
											aria-describedby={why ? 'who-why' : undefined}
											onClick={() => setConfirming(true)}
										>
											Continue
										</Button>
										{why ? (
											<p id="who-why" className="text-xs text-muted-foreground">
												{why}
											</p>
										) : null}
									</div>
								</>
							)}
						</PopoverContent>
					</Popover>
				</div>
			</header>
			<main className="min-h-0 flex-1 p-2 pt-0">
				<div className="mx-auto h-full max-w-3xl overflow-hidden rounded-2xl border bg-background shadow-sm">
					<PromotionFrame promotion={promotion} title={`Preview of ${promotion.title}`} />
				</div>
			</main>
		</div>
	);
}

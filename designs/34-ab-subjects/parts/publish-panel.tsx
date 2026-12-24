'use client';

// The studio editor (07) with its Publish panel (08) open at the first step, where the subject is.
// Every option adds its own test under the subject; the steps after it are the same as today and
// left out, so Continue goes straight to the confirmation.
import { ChevronLeftIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { problemWith, promotion } from './subjects';
import { SubjectFields } from './subject-fields';

export function PublishPanel({
	subjects,
	onSubjects,
	max,
	children,
	confirm,
	action = 'Publish now'
}: {
	subjects: string[];
	onSubjects: (subjects: string[]) => void;
	max?: number;
	/** The test's own settings, while there is more than one subject. */
	children: React.ReactNode;
	/** What happens on confirming, in a sentence or two. */
	confirm: React.ReactNode;
	action?: string;
}) {
	const [open, setOpen] = useState(true);
	const [confirming, setConfirming] = useState(false);
	const why = problemWith(subjects);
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
									<h2 className="text-base font-semibold">{action}?</h2>
									<div className="grid gap-2 text-sm">
										{confirm}
										<p className="text-muted-foreground">
											A copy that has been delivered cannot be changed or taken back.
										</p>
									</div>
									<div className="grid grid-cols-2 gap-2">
										<Button variant="secondary" onClick={() => setConfirming(false)}>
											Back
										</Button>
										<Button onClick={() => setOpen(false)}>{action}</Button>
									</div>
								</>
							) : (
								<>
									<h2 className="text-base font-semibold">Publish this promotion</h2>
									<SubjectFields value={subjects} onChange={onSubjects} max={max} />
									{subjects.length > 1 ? children : null}
									<div className="grid gap-1.5">
										<Label htmlFor="preheader">Preheader</Label>
										<Input id="preheader" defaultValue={promotion.preheader} />
									</div>
									<div className="grid gap-2 border-t pt-4">
										<Button
											disabled={why !== null}
											aria-describedby={why ? 'subject-why' : undefined}
											onClick={() => setConfirming(true)}
										>
											Continue
										</Button>
										{why ? (
											<p id="subject-why" className="text-xs text-muted-foreground">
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

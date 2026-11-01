'use client';

// New promotion (06): a name and the gallery template to start from. The promotion gets its own
// copy of the template (`templates.startPromotion`), and the editor opens on it.
import { useMutation, useQuery } from 'convex/react';
import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { maxNameLength } from '@/convex/lib/templateLimits';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { editorHref } from '@/lib/studio';
import { useStudioPublisher } from './use-studio-publisher';

export function NewPromotionDialog({
	open,
	onOpenChange,
	startFrom
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The template chosen when the dialog opens. */
	startFrom?: Id<'templates'>;
}) {
	const router = useRouter();
	// Rendered in the header, outside `WhenAuthenticated`: it asks only once opened, and once
	// Convex has the caller's token.
	const publisher = useStudioPublisher(open);
	const gallery = useQuery(
		api.templates.gallery,
		open && publisher ? { publisherId: publisher._id } : 'skip'
	);
	const start = useMutation(api.templates.startPromotion);
	const [title, setTitle] = useState('');
	const [chosen, setChosen] = useState<Id<'templates'> | null>(null);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const templateId = chosen ?? startFrom ?? gallery?.[0]?._id ?? null;
	const templateName = gallery?.find((t) => t._id === templateId)?.name;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<form
					className="grid gap-6"
					onSubmit={async (event) => {
						event.preventDefault();
						if (!templateId || !title.trim()) return;
						setPending(true);
						try {
							const started = await start({ templateId, title });
							router.push(editorHref(started.templateId));
						} catch (cause) {
							console.error('Could not start the promotion', cause);
							setError(
								rateLimitRefusal(cause) ??
									'Couldn’t create it. Check your connection and try again.'
							);
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>New promotion</DialogTitle>
						<DialogDescription>
							It starts as a copy of a template. Editing it never changes the template.
						</DialogDescription>
					</DialogHeader>
					{gallery?.length === 0 ? (
						<p className="text-sm">
							Your gallery has no templates yet.{' '}
							<Link href="/studio/templates" className="underline underline-offset-4">
								Create one in Templates
							</Link>{' '}
							first.
						</p>
					) : (
						<>
							<div className="grid gap-1.5">
								<Label htmlFor="promotion-title">Name</Label>
								<Input
									id="promotion-title"
									required
									maxLength={maxNameLength}
									placeholder="e.g. Holiday gift guide"
									value={title}
									onChange={(event) => setTitle(event.target.value)}
								/>
							</div>
							<div className="grid gap-1.5">
								<Label id="start-from-label">Start from</Label>
								<Select
									value={templateId}
									onValueChange={(value) => value && setChosen(value as Id<'templates'>)}
								>
									<SelectTrigger aria-labelledby="start-from-label" className="w-full">
										{templateName ?? 'Loading templates…'}
									</SelectTrigger>
									<SelectContent>
										{gallery?.map((template) => (
											<SelectItem key={template._id} value={template._id}>
												{template.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</>
					)}
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
					<DialogFooter showCloseButton>
						<Button type="submit" disabled={pending || !templateId || !title.trim()}>
							Create and edit
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function NewPromotionButton() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button size="sm" className="shrink-0" onClick={() => setOpen(true)}>
				<PlusIcon />
				<span className="max-sm:sr-only">New promotion</span>
			</Button>
			{/* Keyed by `open`, so each opening starts empty. */}
			<NewPromotionDialog key={String(open)} open={open} onOpenChange={setOpen} />
		</>
	);
}

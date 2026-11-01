'use client';

// Templates: a gallery of live thumbnails with the name and a "…" menu under each (06,
// option 2's). Duplicate lives in the menu; New template starts a blank one.
import { useMutation, useQuery } from 'convex/react';
import { EllipsisIcon, LayoutTemplateIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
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
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { maxNameLength } from '@/convex/lib/templateLimits';
import { formatReceived } from '@/lib/inbox';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { editorHref, type GalleryTemplate } from '@/lib/studio';
import { NewPromotionDialog } from './new-promotion';
import { TemplateThumb } from './template-thumb';
import { useStudioPublisher } from './use-studio-publisher';

function NewTemplateDialog({
	publisherId,
	open,
	onOpenChange
}: {
	publisherId: Id<'publishers'>;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const router = useRouter();
	const create = useMutation(api.templates.create);
	const [name, setName] = useState('');
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<form
					className="grid gap-6"
					onSubmit={async (event) => {
						event.preventDefault();
						if (!name.trim()) return;
						setPending(true);
						try {
							router.push(editorHref(await create({ publisherId, name })));
						} catch (cause) {
							console.error('Could not create the template', cause);
							setError(
								rateLimitRefusal(cause) ??
									'Couldn’t create it. Check your connection and try again.'
							);
							setPending(false);
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>New template</DialogTitle>
						<DialogDescription>A blank template for your gallery.</DialogDescription>
					</DialogHeader>
					<div className="grid gap-1.5">
						<Label htmlFor="new-template-name">Name</Label>
						<Input
							id="new-template-name"
							required
							maxLength={maxNameLength}
							placeholder="e.g. Seasonal collection"
							value={name}
							onChange={(event) => setName(event.target.value)}
						/>
					</div>
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
					<DialogFooter showCloseButton>
						<Button type="submit" disabled={pending || !name.trim()}>
							Create and edit
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function TemplateCard({ template, onUse }: { template: GalleryTemplate; onUse: () => void }) {
	const router = useRouter();
	const duplicate = useMutation(api.templates.duplicate);
	return (
		<li>
			<Link
				href={editorHref(template._id)}
				className="block rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				aria-label={`Edit ${template.name}`}
			>
				<TemplateThumb source={template} name={template.name} />
			</Link>
			<div className="mt-2 flex items-center gap-2">
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-medium">{template.name}</p>
					<p className="text-xs text-muted-foreground">
						Updated {formatReceived(template.updatedAt)} · used in {template.usedIn}
					</p>
				</div>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${template.name}`} />
						}
					>
						<EllipsisIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-44">
						<DropdownMenuItem render={<Link href={editorHref(template._id)} />}>
							Edit
						</DropdownMenuItem>
						<DropdownMenuItem
							onClick={async () => {
								try {
									router.push(editorHref(await duplicate({ templateId: template._id })));
								} catch (error) {
									console.error('Could not duplicate the template', error);
								}
							}}
						>
							Duplicate
						</DropdownMenuItem>
						<DropdownMenuItem onClick={onUse}>Use in a promotion</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</li>
	);
}

export function TemplateGallery() {
	const publisher = useStudioPublisher();
	const gallery = useQuery(
		api.templates.gallery,
		publisher ? { publisherId: publisher._id } : 'skip'
	);
	const [creating, setCreating] = useState(false);
	const [using, setUsing] = useState<Id<'templates'> | null>(null);

	if (!publisher || gallery === undefined) {
		return (
			<div className="grid gap-4 p-4 sm:grid-cols-2 lg:p-6 xl:grid-cols-3" aria-busy="true">
				{[0, 1, 2].map((i) => (
					<Skeleton key={i} className="aspect-4/3" />
				))}
			</div>
		);
	}

	return (
		<div className="p-4 lg:p-6">
			<div className="mb-4 flex justify-end">
				<Button variant="outline" size="sm" onClick={() => setCreating(true)}>
					<PlusIcon />
					New template
				</Button>
			</div>
			{gallery.length ? (
				<ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{gallery.map((template) => (
						<TemplateCard
							key={template._id}
							template={template}
							onUse={() => setUsing(template._id)}
						/>
					))}
				</ul>
			) : (
				<StateMessage
					className="h-auto rounded-lg border py-10"
					words={{
						icon: LayoutTemplateIcon,
						title: 'No templates yet',
						description: 'Templates are starting points: each promotion gets its own copy.'
					}}
				/>
			)}
			{/* Keyed by whether they're open, so each opening starts empty. */}
			<NewTemplateDialog
				key={`template-${creating}`}
				publisherId={publisher._id}
				open={creating}
				onOpenChange={setCreating}
			/>
			<NewPromotionDialog
				key={`promotion-${using}`}
				open={using !== null}
				onOpenChange={(open) => !open && setUsing(null)}
				startFrom={using ?? undefined}
			/>
		</div>
	);
}

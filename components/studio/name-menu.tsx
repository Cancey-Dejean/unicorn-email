'use client';

// The menu on the template's name (07): Rename, Duplicate and Use Tailwind CSS (issue 43).
import { useMutation } from 'convex/react';
import { ChevronDownIcon } from 'lucide-react';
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
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/convex/_generated/api';
import { setTailwind, usesTailwind } from '@/convex/lib/tailwind';
import { maxNameLength } from '@/convex/lib/templateLimits';
import { editorHref } from '@/lib/studio';
import type { TemplateEditor } from './use-template-editor';

function RenameDialog({
	editor,
	open,
	onOpenChange
}: {
	editor: TemplateEditor;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const rename = useMutation(api.templates.rename);
	const [name, setName] = useState(editor.template?.name ?? '');
	const [error, setError] = useState<string | null>(null);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<form
					className="grid gap-6"
					onSubmit={async (event) => {
						event.preventDefault();
						if (!editor.template || !name.trim()) return;
						try {
							await rename({ templateId: editor.template._id, name });
							onOpenChange(false);
						} catch (cause) {
							console.error('Could not rename the template', cause);
							setError('Couldn’t rename it. Check your connection and try again.');
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>Rename</DialogTitle>
						<DialogDescription>
							{editor.template?.promotionId
								? 'The promotion takes the same name.'
								: 'The name shown in your template gallery.'}
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-1.5">
						<Label htmlFor="template-name">Name</Label>
						<Input
							id="template-name"
							required
							maxLength={maxNameLength}
							value={name}
							onChange={(event) => setName(event.target.value)}
							aria-describedby={error ? 'rename-error' : undefined}
						/>
						{error ? (
							<p id="rename-error" role="alert" className="text-sm text-destructive">
								{error}
							</p>
						) : null}
					</div>
					<DialogFooter showCloseButton>
						<Button type="submit" disabled={!name.trim()}>
							Rename
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function NameMenu({ editor }: { editor: TemplateEditor }) {
	const router = useRouter();
	const duplicate = useMutation(api.templates.duplicate);
	const [renaming, setRenaming] = useState(false);
	const name = editor.template?.name ?? '';

	async function duplicateTemplate() {
		if (!editor.template) return;
		// The copy is made from the saved working copy, so save what is on screen first.
		if (editor.status.kind !== 'saved' && (await editor.flush()) !== 'saved') return;
		try {
			const copyId = await duplicate({ templateId: editor.template._id });
			router.push(editorHref(copyId));
		} catch (error) {
			console.error('Could not duplicate the template', error);
		}
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger
					render={<Button variant="ghost" size="sm" className="min-w-0 shrink font-medium" />}
				>
					<span className="truncate">{name}</span>
					<ChevronDownIcon className="text-muted-foreground" />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="w-60">
					<DropdownMenuItem onClick={() => setRenaming(true)}>Rename</DropdownMenuItem>
					<DropdownMenuItem onClick={() => void duplicateTemplate()}>Duplicate</DropdownMenuItem>
					{/* Tailwind is on when the CSS imports it, so the switch adds or removes that line,
					    and history, conflicts and copies carry it with the rest of the CSS. */}
					<DropdownMenuCheckboxItem
						checked={editor.draft ? usesTailwind(editor.draft.css) : false}
						onCheckedChange={(checked) =>
							editor.draft && editor.setCss(setTailwind(editor.draft.css, checked))
						}
					>
						Use Tailwind CSS
					</DropdownMenuCheckboxItem>
				</DropdownMenuContent>
			</DropdownMenu>
			{/* Keyed by `renaming`, so each opening starts from the current name. */}
			<RenameDialog
				key={String(renaming)}
				editor={editor}
				open={renaming}
				onOpenChange={setRenaming}
			/>
		</>
	);
}

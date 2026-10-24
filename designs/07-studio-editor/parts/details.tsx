'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Editor } from './editor-state';

export function Details({ editor, inline = false }: { editor: Editor; inline?: boolean }) {
	return (
		<div className={cn('grid gap-4', inline && 'md:grid-cols-[1fr_1fr_1fr_auto] md:items-end')}>
			<div className="grid gap-1.5">
				<Label htmlFor="promo-name">Name</Label>
				<Input
					id="promo-name"
					value={editor.name}
					onChange={(event) => editor.setName(event.target.value)}
				/>
				{inline ? null : <p className="text-xs text-muted-foreground">Only your team sees this.</p>}
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor="promo-subject">Subject</Label>
				<Input
					id="promo-subject"
					value={editor.subject}
					onChange={(event) => editor.setSubject(event.target.value)}
				/>
				{inline ? null : (
					<p className="text-xs text-muted-foreground">The title subscribers see in their inbox.</p>
				)}
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor="promo-preheader">Preheader</Label>
				<Input
					id="promo-preheader"
					placeholder="One line shown beside the subject"
					value={editor.preheader}
					onChange={(event) => editor.setPreheader(event.target.value)}
				/>
			</div>
			<div className={cn('flex items-center gap-3', !inline && 'rounded-lg border p-3')}>
				<div className="min-w-0 flex-1">
					<Label htmlFor="promo-tailwind">Tailwind CSS</Label>
					{inline ? null : (
						<p className="text-xs text-muted-foreground">
							Use Tailwind classes in your HTML. They are compiled to plain CSS when you save.
						</p>
					)}
				</div>
				<Switch
					id="promo-tailwind"
					checked={editor.tailwind}
					onCheckedChange={(checked) => editor.setTailwind(checked)}
				/>
			</div>
		</div>
	);
}

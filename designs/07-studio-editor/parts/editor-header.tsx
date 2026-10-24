'use client';

// The editor's top bar, shared by options 1-3: way back, name, save state and the next step.
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { isSaveState, saveStates, type Editor } from './editor-state';
import { SaveStatus } from './save-status';

export function EditorHeader({
	editor,
	middle,
	publish
}: {
	editor: Editor;
	middle?: React.ReactNode;
	publish?: React.ReactNode;
}) {
	return (
		<header className="flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:px-3">
			<Button variant="ghost" size="sm">
				<ArrowLeftIcon />
				<span className="sr-only md:not-sr-only">Promotions</span>
			</Button>
			<Separator orientation="vertical" className="data-vertical:h-5" />
			<div className="min-w-0">
				<h1 className="truncate text-sm font-medium">{editor.name}</h1>
				<p className="truncate text-xs text-muted-foreground">{editor.publisher.name} · Draft</p>
			</div>
			<SaveStatus editor={editor} />
			{middle}

			<div className="ms-auto flex items-center gap-2">
				{/* Design-review control: forces each save state so it can be seen. Not part of the app. */}
				<Select
					value={editor.save}
					onValueChange={(value) => isSaveState(value) && editor.setSave(value)}
				>
					<SelectTrigger
						size="sm"
						className="w-36 border-dashed max-lg:hidden"
						aria-label="Save state to preview"
					>
						State: {saveStates.find((s) => s.value === editor.save)?.label}
					</SelectTrigger>
					<SelectContent>
						{saveStates.map((state) => (
							<SelectItem key={state.value} value={state.value}>
								{state.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{publish ?? (
					<Button size="sm" disabled={!editor.canPublish}>
						Continue to publish <ArrowRightIcon />
					</Button>
				)}
			</div>
		</header>
	);
}

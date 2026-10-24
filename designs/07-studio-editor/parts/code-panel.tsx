'use client';

// HTML and CSS tabs over the code editor, with the reason shown when a draft cannot be saved.
import { CircleAlertIcon } from 'lucide-react';
import { CodeEditor } from '@/components/code-editor';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Editor } from './editor-state';

export function CodePanel({ editor }: { editor: Editor }) {
	return (
		<div className="flex h-full min-h-0 flex-col">
			<div className="flex h-10 shrink-0 items-center gap-2 border-b px-2">
				<Tabs
					value={editor.file}
					onValueChange={(value) => (value === 'html' || value === 'css') && editor.setFile(value)}
				>
					<TabsList aria-label="File" className="h-8">
						<TabsTrigger value="html">HTML</TabsTrigger>
						<TabsTrigger value="css">{editor.tailwind ? 'CSS + Tailwind' : 'CSS'}</TabsTrigger>
					</TabsList>
				</Tabs>
				<span className="ms-auto text-xs text-muted-foreground tabular-nums">
					{(editor.bytes / 1000).toFixed(1)} kB
				</span>
			</div>
			{editor.save === 'invalid' ? (
				<Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
					<CircleAlertIcon />
					<AlertTitle>Not saved: the CSS has an unclosed block</AlertTitle>
					<AlertDescription>
						A “{'{'}” on CSS line 41 is never closed. Your last saved version is safe; fix this and
						saving resumes.
					</AlertDescription>
				</Alert>
			) : null}
			<div className="min-h-0 flex-1">
				{editor.file === 'html' ? (
					<CodeEditor
						value={editor.html}
						onChange={editor.setHtml}
						language="html"
						label="Promotion HTML"
					/>
				) : (
					<CodeEditor
						value={editor.css}
						onChange={editor.setCss}
						language="css"
						label="Promotion CSS"
					/>
				)}
			</div>
		</div>
	);
}

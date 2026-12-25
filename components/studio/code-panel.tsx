'use client';

// HTML and CSS tabs over the code editor (07), with Format, the size, and the reason a draft
// can't be saved or a change was refused. An interactive draft has a third tab, its static
// version, which shares the CSS (issue 77, design 29). The editors stay mounted, so each keeps
// its own undo history and cursor when switching tabs.
import type { Diagnostic } from '@codemirror/lint';
import { CircleAlertIcon, WandSparklesIcon, XIcon } from 'lucide-react';
import type { EditorView } from '@codemirror/view';
import { useEffect, useRef, useState } from 'react';
import { CodeEditor } from '@/components/code-editor';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { slotCount, staticFromInteractive } from '@/lib/interactive/studio';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { maxSourceLength } from '@/convex/lib/templateLimits';
import {
	cssProblems,
	formatCount,
	formatSource,
	htmlProblems,
	languageName,
	tooLargeMessage,
	type Language
} from '@/lib/template-source';
import { cn } from '@/lib/utils';
import type { LivePreview } from './use-live-preview';
import type { TemplateEditor } from './use-template-editor';

/** A message about the last thing the designer tried, until they dismiss it or try again. */
type Notice = { title: string; description: string };

/** A tab: the HTML, the CSS, or an interactive draft's static version. */
export type CodeFile = Language | 'static';

/**
 * Tailwind's problems as underlines in the CSS, only while the CSS is still the text they were
 * found in; an edit hides them until the next compile reports.
 */
function tailwindDiagnostics(tailwind: LivePreview['tailwind'], css: string): Diagnostic[] {
	if (tailwind.css !== css) return [];
	return tailwind.problems.map((problem) => {
		// A problem with no place in the CSS is shown on the first line.
		const firstLine = css.indexOf('\n') < 0 ? css.length : css.indexOf('\n');
		return {
			severity: 'error',
			from: problem.from ?? 0,
			to: problem.to ?? firstLine,
			message: problem.message,
			source: 'Tailwind'
		};
	});
}

/** What the editor's other panels can do in the code while it's shown. */
export type CodeControls = {
	/** Puts text at the cursor in the HTML, showing the HTML tab, and selects `select` within it. */
	insertHtml: (text: string, select?: { from: number; to: number }) => void;
	/** Shows a file and selects a range in it, for the checks' Go to. */
	reveal: (language: Language, from: number, to: number) => void;
	/** The HTML selected in the code, or "" when nothing is (Snippets, issue 70). */
	selectedHtml: () => string;
	/** Where the cursor is in the HTML, for Insert's slot (issue 77). */
	htmlCursor: () => number;
	/** Shows a tab, for a problem's Go to (issue 77). */
	showFile: (file: CodeFile) => void;
};

export function CodePanel({
	editor,
	tailwind,
	onControlsReady
}: {
	editor: TemplateEditor;
	tailwind: LivePreview['tailwind'];
	/** Given the controls while the panel is shown, and null after (Images, 11; checks, 47). */
	onControlsReady?: (controls: CodeControls | null) => void;
}) {
	const [chosen, setFile] = useState<CodeFile>('html');
	const [notice, setNotice] = useState<Notice | null>(null);
	const htmlView = useRef<EditorView | null>(null);
	const cssView = useRef<EditorView | null>(null);
	const staticView = useRef<EditorView | null>(null);
	useEffect(() => {
		if (!onControlsReady) return;
		const select = (
			language: Language,
			change: (view: EditorView) => Parameters<EditorView['dispatch']>[0]
		) => {
			const view = (language === 'html' ? htmlView : cssView).current;
			if (!view) return;
			setFile(language);
			view.dispatch({ ...change(view), scrollIntoView: true });
			// After the tab switch has shown the editor.
			requestAnimationFrame(() => view.focus());
		};
		onControlsReady({
			insertHtml: (text, range) =>
				select('html', (view) => {
					const { from, to } = view.state.selection.main;
					return {
						changes: { from, to, insert: text },
						selection: range
							? { anchor: from + range.from, head: from + range.to }
							: { anchor: from + text.length }
					};
				}),
			selectedHtml: () => {
				const view = htmlView.current;
				if (!view) return '';
				const { from, to } = view.state.selection.main;
				return view.state.sliceDoc(from, to);
			},
			reveal: (language, from, to) =>
				select(language, (view) => {
					const length = view.state.doc.length;
					return { selection: { anchor: Math.min(from, length), head: Math.min(to, length) } };
				}),
			htmlCursor: () => htmlView.current?.state.selection.main.head ?? 0,
			showFile: setFile
		});
		return () => onControlsReady(null);
	}, [onControlsReady]);
	const draft = editor.draft;
	if (!draft) return null;

	// With the `interactivePromotions` flag off the studio shows none of its interactive tools
	// (issue 77); the draft keeps its components and static version.
	const interactive =
		editor.template?.interactiveAvailable === true ? draft.interactive : undefined;
	// A draft made static again shows its HTML.
	const file: CodeFile = chosen === 'static' && !interactive ? 'html' : chosen;
	const fallback = interactive?.fallbackHtml ?? '';
	const setFallback = (fallbackHtml: string) =>
		editor.setInteractive((current) => current && { ...current, fallbackHtml });
	const text = file === 'static' ? fallback : draft[file];
	const blocker = editor.status.kind === 'blocked' ? editor.status.blocker : null;

	async function format() {
		if (!draft) return;
		const language: Language = file === 'static' ? 'html' : file;
		try {
			const formatted = await formatSource(language, text);
			setNotice(null);
			if (formatted.length > maxSourceLength) {
				setNotice({
					title: 'Not formatted',
					description: tooLargeMessage(language, formatted.length)
				});
			} else if (file === 'static') setFallback(formatted);
			else if (file === 'html') editor.setHtml(formatted);
			else editor.setCss(formatted);
		} catch (error) {
			// Prettier's first line says what it couldn't parse and where.
			const reason = error instanceof Error ? error.message.split('\n')[0] : '';
			setNotice({
				title: `Couldn’t format the ${file === 'static' ? 'static version' : languageName[file]}`,
				description: `${reason} Fix it and try again.`.trim()
			});
		}
	}

	const reject = (language: Language) => (length: number) =>
		setNotice({
			title: 'That change wasn’t made',
			description: `${tooLargeMessage(language, length)} Nothing was added.`
		});

	const editorProps = {
		maxLength: maxSourceLength,
		onSave: () => void editor.flush(),
		onFormat: () => void format()
	};

	return (
		<div className="@container/code flex h-full min-h-0 flex-col">
			<div className="flex h-10 shrink-0 items-center gap-2 border-b px-2">
				<Tabs
					value={file}
					onValueChange={(value) =>
						(value === 'html' || value === 'css' || value === 'static') && setFile(value)
					}
				>
					<TabsList aria-label="File" className="h-8">
						<TabsTrigger value="html">HTML</TabsTrigger>
						<TabsTrigger value="css">CSS</TabsTrigger>
						{interactive ? (
							<TabsTrigger value="static">
								<span className="@max-sm/code:sr-only">Static version</span>
								<span className="@sm/code:hidden" aria-hidden>
									Static
								</span>
								{fallback.trim() === '' ? (
									<>
										<span aria-hidden className="size-1.5 rounded-full bg-destructive" />
										<span className="sr-only">(required)</span>
									</>
								) : null}
							</TabsTrigger>
						) : null}
					</TabsList>
				</Tabs>
				{interactive ? (
					<span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums @max-[27rem]/code:hidden">
						{slotCount(draft.html)} {slotCount(draft.html) === 1 ? 'slot' : 'slots'}
					</span>
				) : null}
				<span
					className={cn(
						'ms-auto text-xs whitespace-nowrap text-muted-foreground tabular-nums',
						text.length > maxSourceLength * 0.9 && 'text-destructive'
					)}
					title={`${formatCount(text.length)} of ${formatCount(maxSourceLength)} characters`}
				>
					{(text.length / 1000).toFixed(1)}k / {maxSourceLength / 1000}k
					<span className="sr-only"> characters</span>
				</span>
				<TooltipProvider>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									variant="ghost"
									size="icon-sm"
									onClick={() => void format()}
									aria-label="Format"
									aria-keyshortcuts="Shift+Alt+F"
								/>
							}
						>
							<WandSparklesIcon />
						</TooltipTrigger>
						<TooltipContent side="bottom">Format (Shift+Alt+F)</TooltipContent>
					</Tooltip>
				</TooltipProvider>
			</div>
			{blocker ? (
				<Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
					<CircleAlertIcon />
					<AlertTitle>{blocker.title}</AlertTitle>
					<AlertDescription>{blocker.description}</AlertDescription>
				</Alert>
			) : null}
			{notice ? (
				<Alert role="alert" className="rounded-none border-x-0 border-t-0">
					<CircleAlertIcon />
					<AlertTitle>{notice.title}</AlertTitle>
					<AlertDescription>{notice.description}</AlertDescription>
					<AlertAction>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Dismiss"
							onClick={() => setNotice(null)}
						>
							<XIcon />
						</Button>
					</AlertAction>
				</Alert>
			) : null}
			<div className="relative min-h-0 flex-1">
				<CodeEditor
					className={cn('absolute inset-0', file !== 'html' && 'hidden')}
					value={draft.html}
					onChange={editor.setHtml}
					language="html"
					label={interactive ? 'Interactive version HTML' : 'Promotion HTML'}
					problems={htmlProblems}
					viewRef={htmlView}
					onReject={reject('html')}
					{...editorProps}
				/>
				<CodeEditor
					className={cn('absolute inset-0', file !== 'css' && 'hidden')}
					value={draft.css}
					onChange={editor.setCss}
					language="css"
					label={interactive ? 'CSS, shared by both versions' : 'Promotion CSS'}
					problems={cssProblems}
					viewRef={cssView}
					extraProblems={tailwindDiagnostics(tailwind, draft.css)}
					onReject={reject('css')}
					{...editorProps}
				/>
				{interactive && fallback === '' ? (
					<div
						className={cn(
							'absolute inset-0 grid place-items-center p-6 text-center',
							file !== 'static' && 'hidden'
						)}
					>
						<div className="flex max-w-xs flex-col items-center gap-3">
							<p className="text-sm font-medium">Write the static version</p>
							<p className="text-sm text-muted-foreground">
								What readers see without script. Start from your HTML with each slot marked for its
								component’s text, then edit it.
							</p>
							<Button size="sm" onClick={() => setFallback(staticFromInteractive(draft.html))}>
								Start from the interactive HTML
							</Button>
							<Button size="sm" variant="ghost" onClick={() => setFallback('\n')}>
								Start empty
							</Button>
						</div>
					</div>
				) : interactive ? (
					<CodeEditor
						className={cn('absolute inset-0', file !== 'static' && 'hidden')}
						value={fallback}
						onChange={setFallback}
						language="html"
						label="Static version HTML"
						problems={htmlProblems}
						viewRef={staticView}
						onReject={reject('html')}
						{...editorProps}
					/>
				) : null}
			</div>
		</div>
	);
}

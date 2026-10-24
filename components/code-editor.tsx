'use client';

// A CodeMirror 6 editor for one language. Edits call `onChange`; a new `value` from outside
// (restoring a revision, for example) replaces the text.
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { EditorView, basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

// Syntax colours as Tailwind classes so they follow light and dark mode and keep AA contrast.
const highlight = HighlightStyle.define([
	{ tag: [tags.tagName, tags.keyword], class: 'text-blue-700 dark:text-blue-400' },
	{
		tag: [tags.attributeName, tags.propertyName],
		class: 'text-amber-700 dark:text-amber-400'
	},
	{
		tag: [tags.string, tags.attributeValue, tags.number, tags.color, tags.unit],
		class: 'text-emerald-700 dark:text-emerald-400'
	},
	{ tag: [tags.className, tags.labelName], class: 'text-violet-700 dark:text-violet-400' },
	{ tag: [tags.comment, tags.meta], class: 'text-muted-foreground italic' }
]);

// Chrome from the theme tokens, so the editor switches with dark mode.
const theme = EditorView.theme({
	'&': {
		height: '100%',
		fontSize: '13px',
		color: 'var(--foreground)',
		backgroundColor: 'var(--background)'
	},
	'.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, monospace)' },
	'.cm-content': { caretColor: 'var(--foreground)' },
	'.cm-cursor': { borderLeftColor: 'var(--foreground)' },
	'.cm-gutters': {
		color: 'var(--muted-foreground)',
		backgroundColor: 'var(--background)',
		borderRightColor: 'var(--border)'
	},
	'.cm-activeLine, .cm-activeLineGutter': {
		backgroundColor: 'color-mix(in oklab, var(--muted) 50%, transparent)'
	},
	'&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
		{ backgroundColor: 'color-mix(in oklab, var(--ring) 35%, transparent)' }
});

export function CodeEditor({
	value,
	onChange,
	language,
	label,
	className
}: {
	value: string;
	onChange: (value: string) => void;
	language: 'html' | 'css';
	/** Accessible name for the editing area. */
	label: string;
	className?: string;
}) {
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<EditorView | null>(null);
	// The listener is created once, so it reads the latest callback through a ref.
	const onChangeRef = useRef(onChange);
	useEffect(() => {
		onChangeRef.current = onChange;
	});

	useEffect(() => {
		const editor = new EditorView({
			parent: host.current ?? undefined,
			extensions: [
				basicSetup,
				language === 'html' ? html() : css(),
				EditorView.lineWrapping,
				// An explicit tabindex, so checkers see the scroller has focusable content.
				EditorView.contentAttributes.of({ 'aria-label': label, tabindex: '0' }),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) onChangeRef.current(update.state.doc.toString());
				}),
				syntaxHighlighting(highlight),
				theme
			]
		});
		view.current = editor;
		return () => {
			editor.destroy();
			view.current = null;
		};
	}, [language, label]);

	// Fill the editor, and replace its text when `value` changes from outside it.
	useEffect(() => {
		const editor = view.current;
		if (editor && value !== editor.state.doc.toString()) {
			editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
		}
	}, [value, language, label]);

	return (
		<div ref={host} className={cn('h-full min-h-0 overflow-hidden bg-background', className)} />
	);
}

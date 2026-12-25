'use client';

// A CodeMirror 6 editor for one language. Edits call `onChange`; a new `value` from outside
// (restoring a revision, for example) replaces the text, as one undoable change.
//
// Tab is left to move focus, so the editor never traps the keyboard; indent with Mod-] and
// outdent with Mod-[. Problems are underlined; F8 goes to the next, Mod-Shift-m lists them.
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { linter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { EditorView, basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import { textReplacement } from '@/lib/text-replacement';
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

/** An explicit tabindex, so checkers see the scroller has focusable content. */
const labelled = (label: string) =>
	EditorView.contentAttributes.of({ 'aria-label': label, tabindex: '0' });

type CodeEditorProps = {
	value: string;
	onChange: (value: string) => void;
	language: 'html' | 'css';
	/** Accessible name for the editing area. */
	label: string;
	className?: string;
	/** Problems to underline in the text. */
	problems?: (text: string) => Diagnostic[];
	/** More problems, found elsewhere for the current text, such as by a compiler. */
	extraProblems?: Diagnostic[];
	/** Longest the text may get. A change that would pass it is dropped and `onReject` called. */
	maxLength?: number;
	/** Called with the length a dropped change would have made. */
	onReject?: (length: number) => void;
	/** Mod-s. */
	onSave?: () => void;
	/** Shift-Alt-f. */
	onFormat?: () => void;
	/** Set to the CodeMirror view while it exists, for callers that insert text at the cursor. */
	viewRef?: React.RefObject<EditorView | null>;
};

export function CodeEditor({
	value,
	onChange,
	language,
	label,
	className,
	...callbacks
}: CodeEditorProps) {
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<EditorView | null>(null);
	// The extensions are created once, so they read the latest props through a ref.
	const props = useRef({ value, onChange, label, ...callbacks });
	useEffect(() => {
		props.current = { value, onChange, label, ...callbacks };
	});
	// The label can change while someone is writing, when a draft becomes interactive. Swapped in
	// place: making the editor again would lose the cursor and the undo history.
	const labelling = useRef(new Compartment());
	const allProblems = (text: string): Diagnostic[] => [
		...(props.current.problems?.(text) ?? []),
		...(props.current.extraProblems ?? []).filter((p) => p.to <= text.length)
	];

	useEffect(() => {
		const editor = new EditorView({
			parent: host.current ?? undefined,
			// Starts with the text, so the first undo doesn't empty the editor.
			doc: props.current.value,
			extensions: [
				basicSetup,
				language === 'html' ? html() : css(),
				EditorView.lineWrapping,
				labelling.current.of(labelled(props.current.label)),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) props.current.onChange(update.state.doc.toString());
				}),
				// Growing past the limit is refused whole, so a paste never lands half-cut.
				EditorState.changeFilter.of((tr) => {
					const max = props.current.maxLength;
					if (max === undefined || !tr.docChanged) return true;
					const length = tr.newDoc.length;
					if (length <= max || length <= tr.startState.doc.length) return true;
					props.current.onReject?.(length);
					return false;
				}),
				linter((v) => allProblems(v.state.doc.toString()), { delay: 300 }),
				Prec.high(
					keymap.of([
						{
							key: 'Mod-s',
							preventDefault: true,
							run: () => {
								props.current.onSave?.();
								return true;
							}
						},
						{
							key: 'Shift-Alt-f',
							run: () => {
								if (!props.current.onFormat) return false;
								props.current.onFormat();
								return true;
							}
						}
					])
				),
				syntaxHighlighting(highlight),
				theme
			]
		});
		view.current = editor;
		const outside = props.current.viewRef;
		if (outside) outside.current = editor;
		return () => {
			editor.destroy();
			view.current = null;
			if (outside) outside.current = null;
		};
	}, [language]);

	useEffect(() => {
		view.current?.dispatch({ effects: labelling.current.reconfigure(labelled(label)) });
	}, [label]);

	// Problems found elsewhere arrive after the linter has run on the text, so show them as
	// they come rather than waiting for the next edit.
	const extraProblems = callbacks.extraProblems;
	useEffect(() => {
		const editor = view.current;
		if (!editor) return;
		editor.dispatch(setDiagnostics(editor.state, allProblems(editor.state.doc.toString())));
	}, [extraProblems]);

	// Fill the editor, and replace its text when `value` changes from outside it.
	useEffect(() => {
		const editor = view.current;
		if (editor && value !== editor.state.doc.toString()) {
			const { changes, move } = textReplacement(editor.state.doc.toString(), value);
			const { anchor, head } = editor.state.selection.main;
			editor.dispatch({ changes, selection: { anchor: move(anchor), head: move(head) } });
		}
	}, [value, language]);

	return (
		<div ref={host} className={cn('h-full min-h-0 overflow-hidden bg-background', className)} />
	);
}

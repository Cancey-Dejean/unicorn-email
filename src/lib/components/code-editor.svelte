<!--
	A CodeMirror 6 editor for one language. `value` is two-way bound; edits made in the editor
	update it, and changes made elsewhere (restoring a revision, for example) replace the text.
-->
<script lang="ts">
	import { css } from '@codemirror/lang-css';
	import { html } from '@codemirror/lang-html';
	import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
	import { tags } from '@lezer/highlight';
	import { EditorView, basicSetup } from 'codemirror';
	import { cn } from '$lib/utils.js';

	let {
		value = $bindable(''),
		language,
		label,
		class: className
	}: {
		value?: string;
		language: 'html' | 'css';
		/** Accessible name for the editing area. */
		label: string;
		class?: string;
	} = $props();

	let view: EditorView | undefined;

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

	function mount(node: HTMLElement) {
		view = new EditorView({
			doc: value,
			parent: node,
			extensions: [
				basicSetup,
				language === 'html' ? html() : css(),
				EditorView.lineWrapping,
				EditorView.contentAttributes.of({ 'aria-label': label }),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) value = update.state.doc.toString();
				}),
				syntaxHighlighting(highlight),
				// Chrome from the theme tokens, so the editor switches with dark mode.
				EditorView.theme({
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
				})
			]
		});
		return () => view?.destroy();
	}

	// Replace the document when `value` changes from outside the editor.
	$effect(() => {
		const next = value;
		if (view && next !== view.state.doc.toString()) {
			view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
		}
	});
</script>

<div {@attach mount} class={cn('h-full min-h-0 overflow-hidden bg-background', className)}></div>

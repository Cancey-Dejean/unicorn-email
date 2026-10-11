<!--
	A CodeMirror 6 editor for one language. `value` is two-way bound; edits made in the editor
	update it, and changes made elsewhere (restoring a revision, for example) replace the text.
-->
<script lang="ts">
	import { css } from '@codemirror/lang-css';
	import { html } from '@codemirror/lang-html';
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
				EditorView.theme({
					'&': { height: '100%', fontSize: '13px' },
					'.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, monospace)' }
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

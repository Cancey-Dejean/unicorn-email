'use client';

// The components panel's state over the editor's draft (issue 77): which component is chosen,
// the problems, and Insert, Remove, props and Make static, each changing the HTML's slots and
// the manifest together so they stay in the same order.
import { useMemo, useState, type RefObject } from 'react';
import { registry, type RegistryEntry } from '@/lib/interactive/registry';
import {
	findProblems,
	moveItem,
	removeSlot,
	slotIndexAt,
	slotMarkup,
	slotRanges,
	type PlacedComponent
} from '@/lib/interactive/studio';
import { studioDocs } from '@/lib/interactive/studio-docs';
import { assetOrigin } from '@/lib/studio';
import type { CodeControls } from '../code-panel';
import type { TemplateEditor } from '../use-template-editor';
import { emptyValue } from './props-form';

/** `html` with every slot taken out, for a draft made static again. */
function withoutSlots(html: string) {
	let out = html;
	for (let index = slotRanges(html).length - 1; index >= 0; index--) out = removeSlot(out, index);
	return out;
}

export function useComponents(editor: TemplateEditor, controls: RefObject<CodeControls | null>) {
	const [chosen, setSelected] = useState<number | null>(null);
	const html = editor.draft?.html ?? '';
	const interactive = editor.draft?.interactive;
	const problems = useMemo(
		() =>
			interactive
				? findProblems({ html, interactive, assets: { origin: assetOrigin } }, registry)
				: [],
		[html, interactive]
	);
	const count = interactive?.manifest.length ?? 0;
	// A component removed elsewhere (a restore, another tab) can't stay chosen.
	const selected = chosen !== null && chosen < count ? chosen : null;

	return {
		interactive,
		problems,
		selected,
		setSelected,

		/**
		 * Puts an empty slot at the cursor in the HTML, or at the end with the code hidden, and the
		 * component at the same place in the list: after the components whose slots come before it.
		 */
		insert: (entry: RegistryEntry) => {
			const view = controls.current;
			const at = view ? view.htmlCursor() : html.length;
			const index = Math.min(slotIndexAt(html, at), count);
			if (view) view.insertHtml(slotMarkup);
			else editor.setHtml(`${html}${html.endsWith('\n') || !html ? '' : '\n'}${slotMarkup}\n`);
			const placed: PlacedComponent = {
				name: entry.name,
				version: entry.version,
				props: studioDocs[entry.name]?.starter() ?? emptyValue(entry.props)
			};
			editor.setInteractive((current) => {
				const manifest = current?.manifest ?? [];
				return {
					manifest: [...manifest.slice(0, index), placed, ...manifest.slice(index)],
					fallbackHtml: current?.fallbackHtml ?? ''
				};
			});
			setSelected(index);
		},

		/** Takes out the component and its slot. */
		remove: (index: number) => {
			editor.setHtml(removeSlot(html, index));
			editor.setInteractive(
				(current) =>
					current && { ...current, manifest: current.manifest.filter((_, n) => n !== index) }
			);
			setSelected(null);
		},

		/** Puts a component in another slot; the HTML's slots stay where they are. */
		move: (from: number, to: number) => {
			editor.setInteractive(
				(current) => current && { ...current, manifest: moveItem(current.manifest, from, to) }
			);
			setSelected(null);
		},

		changeProps: (index: number, props: unknown) => {
			editor.setInteractive(
				(current) =>
					current && {
						...current,
						manifest: current.manifest.map((item, n) => (n === index ? { ...item, props } : item))
					}
			);
		},

		/** Back to a static promotion: no components, no slots, no static version. */
		makeStatic: () => {
			editor.setHtml(withoutSlots(html));
			editor.setInteractive(() => undefined);
			setSelected(null);
		}
	};
}

// The runtime's studio preview mode (ADR-004, issue 77). Only in a document the frames server
// marked as a preview (`<meta name="unicorn-preview">`, first in `<head>`): readers' documents
// never have it, and their hosts drop what this sends anyway.
//
// It draws an outline and the component's `name@version` over a slot while the pointer is on it,
// in an overlay of its own whose shadow root the designer's CSS can't reach, and tells the studio
// which slot was clicked. The click still reaches the component, so the designer can try it.
import type { FrameHost } from './host';

/** The `<meta>` the frames server puts first in `<head>` (`previewMarkerName` in frames/document). */
const markerName = 'unicorn-preview';
const slotTag = 'unicorn-slot';
const overlayTag = 'unicorn-preview-overlay';

/** Whether this document is a studio preview: the marker, as a child of `<head>`, before the manifest. */
export function isPreviewDocument(document: Document) {
	const first = document.head?.firstElementChild;
	return (
		first !== null &&
		first !== undefined &&
		first.localName === 'meta' &&
		first.getAttribute('name') === markerName
	);
}

const overlayStyle = `
.box {
	position: fixed;
	display: none;
	box-sizing: border-box;
	border: 2px dashed #0ea5e9;
	border-radius: 6px;
	pointer-events: none;
}
.tab {
	position: absolute;
	inset-inline-start: -2px;
	bottom: 100%;
	margin-bottom: 2px;
	padding: 2px 6px;
	border-radius: 3px;
	background: #0ea5e9;
	color: #fff;
	font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
	white-space: nowrap;
}
.tab.inside {
	bottom: auto;
	top: 0;
	margin: 0;
}
`;

/**
 * Turns on preview mode for the mounted slots, labelled `labels[i]` (`name@version`, in slot
 * order). Call only after the runtime mounted, so the slots match the manifest.
 */
export function startPreview(window: Window, host: FrameHost, labels: readonly string[]) {
	const document = window.document;
	const slots = Array.from(document.body.querySelectorAll(slotTag));
	const overlay = document.createElement(overlayTag);
	// Inline, so the designer's CSS has to fight it to move it; and only their own preview suffers.
	overlay.style.cssText =
		'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;';
	const root = overlay.attachShadow({ mode: 'open' });
	const style = document.createElement('style');
	style.textContent = overlayStyle;
	const box = document.createElement('div');
	box.className = 'box';
	const tab = document.createElement('span');
	tab.className = 'tab';
	box.append(tab);
	root.append(style, box);
	document.documentElement.append(overlay);

	let shown = -1;
	const slotIn = (event: Event) => {
		for (const target of event.composedPath()) {
			const index = slots.indexOf(target as Element);
			if (index !== -1) return index;
		}
		return -1;
	};
	const place = () => {
		if (shown === -1) {
			box.style.display = 'none';
			return;
		}
		const rect = slots[shown].getBoundingClientRect();
		const gap = 4;
		box.style.display = 'block';
		box.style.left = `${rect.left - gap}px`;
		box.style.top = `${rect.top - gap}px`;
		box.style.width = `${rect.width + gap * 2}px`;
		box.style.height = `${rect.height + gap * 2}px`;
		// No room above the slot: the tab sits inside the outline instead.
		tab.classList.toggle('inside', rect.top - gap < 22);
	};
	const show = (index: number) => {
		if (index === shown) return;
		shown = index;
		tab.textContent = index === -1 ? '' : (labels[index] ?? '');
		place();
	};

	window.addEventListener('pointermove', (event) => show(slotIn(event)), true);
	document.documentElement.addEventListener('pointerleave', () => show(-1));
	window.addEventListener('scroll', place, true);
	window.addEventListener('resize', place);
	window.addEventListener(
		'click',
		(event) => {
			const index = slotIn(event);
			if (index !== -1) host.preview({ type: 'select', slot: index });
		},
		true
	);
}

/**
 * The components' `name@version`, in slot order, from the manifest `mountAll` has already read and
 * checked; empty if it can't be read.
 */
export function manifestLabels(document: Document): string[] {
	try {
		const manifest: unknown = JSON.parse(
			document.head.querySelector('script[type="application/json"]')?.textContent ?? ''
		);
		if (!Array.isArray(manifest)) return [];
		return manifest.map((item: { name?: unknown; version?: unknown }) =>
			typeof item?.name === 'string' && typeof item.version === 'string'
				? `${item.name}@${item.version}`
				: ''
		);
	} catch {
		return [];
	}
}

/** Tells the studio what the runtime did, and turns on the outlines if it mounted. */
export function reportToStudio(
	window: Window,
	host: FrameHost,
	result: { state: 'mounted'; mounted: number; failed: number } | { state: 'refused' }
) {
	if (result.state === 'refused') {
		host.preview({ type: 'status', state: 'refused' });
		return;
	}
	host.preview({
		type: 'status',
		state: 'mounted',
		mounted: result.mounted,
		failed: result.failed
	});
	startPreview(window, host, manifestLabels(window.document));
}

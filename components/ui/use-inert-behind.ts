'use client';

import * as React from 'react';

/** How many open popups made each element inert, so nested ones release it in turn. */
const holds = new WeakMap<Element, number>();

/**
 * Makes everything outside the popup's Base UI portal `inert`, as a native modal `<dialog>` does
 * (issue 188). Base UI only hides the page from screen readers, and its focus guards hand focus
 * back a frame after Tab reaches them, so a held-down Tab could reach the page behind in between.
 * The backdrop and guards inside the portal are left alone.
 */
function inertBehind(popup: HTMLElement) {
	const made: Element[] = [];
	const portal = popup.closest('[data-base-ui-portal]') ?? popup;
	for (let node: Element = portal; node.parentElement && node !== document.body;) {
		const parent: Element = node.parentElement;
		for (const sibling of parent.children) {
			if (sibling === node || sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE') continue;
			const count = holds.get(sibling) ?? 0;
			// Inert already, and not by us: leave it as it is.
			if (count === 0 && sibling.hasAttribute('inert')) continue;
			if (count === 0) sibling.setAttribute('inert', '');
			holds.set(sibling, count + 1);
			made.push(sibling);
		}
		node = parent;
	}
	return () => {
		for (const element of made) {
			const count = (holds.get(element) ?? 1) - 1;
			if (count > 0) holds.set(element, count);
			else {
				holds.delete(element);
				element.removeAttribute('inert');
			}
		}
	};
}

/**
 * A ref for a Base UI popup that keeps the page behind it inert while it is open. It follows the
 * popup's `data-open` attribute, so the page comes back as soon as closing starts and focus can
 * return to the button that opened it.
 */
export function useInertBehind(enabled = true) {
	const [popup, setPopup] = React.useState<HTMLElement | null>(null);
	React.useEffect(() => {
		if (!enabled || !popup) return;
		let release: (() => void) | undefined;
		const sync = () => {
			const open = popup.hasAttribute('data-open');
			if (open && !release) release = inertBehind(popup);
			if (!open && release) {
				release();
				release = undefined;
			}
		};
		sync();
		const observer = new MutationObserver(sync);
		observer.observe(popup, { attributes: true, attributeFilter: ['data-open'] });
		return () => {
			observer.disconnect();
			release?.();
		};
	}, [enabled, popup]);
	return setPopup;
}

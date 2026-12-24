import { useEffect, useState } from 'react';

/**
 * Shown open for review. Opened after mount: a dialog open on the first render skips its opening
 * animation and stays invisible.
 */
export function useOpenAfterMount() {
	const state = useState(false);
	const setOpen = state[1];
	useEffect(() => {
		const frame = requestAnimationFrame(() => setOpen(true));
		return () => cancelAnimationFrame(frame);
	}, [setOpen]);
	return state;
}

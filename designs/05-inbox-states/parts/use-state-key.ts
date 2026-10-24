import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { stateFor } from './states';

/** The state on show. `?state=<key>` opens a specific one, so each can be linked to. */
export function useStateKey() {
	const initial = useSearchParams().get('state');
	const [key, setKey] = useState(() => stateFor(initial).key);
	return { key, setKey, current: stateFor(key) };
}

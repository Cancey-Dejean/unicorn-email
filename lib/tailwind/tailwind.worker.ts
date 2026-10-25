// Compiles a template's Tailwind for the studio's live preview (issue 43), off the main thread,
// so typing never waits for it. The client in ./compile.ts sends one request at a time per
// change and stops this worker when a compile runs too long.
import { compileTailwind } from '@/convex/lib/tailwind';
import type { CompileRequest, CompileResponse } from './compile';

// The worker's global scope, typed by hand: the app's TypeScript settings use the DOM library.
const scope = globalThis as unknown as {
	addEventListener(type: 'message', listener: (event: MessageEvent<CompileRequest>) => void): void;
	postMessage(message: CompileResponse): void;
};

scope.addEventListener('message', (event) => {
	const { id, html, css } = event.data;
	void compileTailwind({ html, css }).then((result) => scope.postMessage({ id, result }));
});

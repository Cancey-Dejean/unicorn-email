// The studio's side of the Tailwind worker (issue 43).
import {
	compileTimeLimitMs,
	type CompileResult,
	type TailwindProblem
} from '@/convex/lib/tailwind';

export type CompileRequest = { id: number; html: string; css: string };
export type CompileResponse = { id: number; result: CompileResult };

const problem = (message: string): TailwindProblem => ({
	message,
	from: null,
	to: null,
	line: null
});

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, (result: CompileResult) => void>();

function stopWorker() {
	worker?.terminate();
	worker = null;
}

function startWorker(): Worker {
	if (worker) return worker;
	const started = new Worker(new URL('./tailwind.worker.ts', import.meta.url), {
		type: 'module',
		name: 'tailwind'
	});
	started.addEventListener('message', (event: MessageEvent<CompileResponse>) => {
		waiting.get(event.data.id)?.(event.data.result);
		waiting.delete(event.data.id);
	});
	started.addEventListener('error', (event) => {
		console.error('The Tailwind worker failed', event);
		for (const [id, settle] of waiting) {
			settle({
				ok: false,
				problems: [problem('Tailwind couldn’t start. Reload the page to try again.')]
			});
			waiting.delete(id);
		}
		stopWorker();
	});
	worker = started;
	return started;
}

/**
 * Compiles in the worker. Resolves `null` if `signal` aborts first, because a newer edit has
 * replaced this one. A compile that runs past the time limit stops the worker, so a runaway
 * compile can't keep a core busy; the next request starts a fresh one.
 */
export function compileInWorker(
	source: { html: string; css: string },
	signal: AbortSignal
): Promise<CompileResult | null> {
	return new Promise((resolve) => {
		const id = ++nextId;
		const finish = (result: CompileResult | null) => {
			clearTimeout(timer);
			waiting.delete(id);
			resolve(result);
		};
		const timer = setTimeout(() => {
			stopWorker();
			finish({
				ok: false,
				problems: [
					problem(
						`Tailwind took longer than ${compileTimeLimitMs / 1000} seconds. Use fewer classes or a shorter @theme.`
					)
				]
			});
		}, compileTimeLimitMs);
		signal.addEventListener('abort', () => finish(null), { once: true });
		waiting.set(id, finish);
		startWorker().postMessage({ id, ...source } satisfies CompileRequest);
	});
}

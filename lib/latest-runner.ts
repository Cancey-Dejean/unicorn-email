/**
 * Runs a function on the latest of a stream of inputs: debounced, and with any earlier run
 * cancelled. A run that was overtaken never reports its result, so an older, slower result
 * can't replace a newer one.
 *
 * The live preview (issue 45) runs every edit through one of these. Today the run hands the
 * source straight back; Tailwind compilation (issue 43) is asynchronous and uses the signal to
 * stop work nobody will see.
 */
export type LatestRunner<Input> = {
	/** Replaces whatever is waiting or running with `input`. */
	schedule(input: Input, options?: { immediate?: boolean }): void;
	/** Cancels whatever is waiting or running. The runner can be scheduled again afterwards. */
	cancel(): void;
};

export function createLatestRunner<Input, Output>({
	delay,
	run,
	onResult
}: {
	delay: number;
	run: (input: Input, signal: AbortSignal) => Output | Promise<Output>;
	onResult: (output: Output) => void;
}): LatestRunner<Input> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | undefined;

	const cancel = () => {
		clearTimeout(timer);
		timer = undefined;
		controller?.abort();
		controller = undefined;
	};

	const start = async (input: Input) => {
		const current = new AbortController();
		controller = current;
		const output = await run(input, current.signal);
		if (!current.signal.aborted) onResult(output);
	};

	return {
		schedule(input, { immediate = false } = {}) {
			cancel();
			if (immediate) {
				void start(input);
				return;
			}
			timer = setTimeout(() => {
				timer = undefined;
				void start(input);
			}, delay);
		},
		cancel
	};
}

import { afterEach, beforeEach, describe, expect, test, vi } from 'vite-plus/test';
import { createLatestRunner } from './latest-runner';

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe('createLatestRunner', () => {
	test('a burst of inputs runs once, with the last one, after the delay', async () => {
		const run = vi.fn((input: string) => input.toUpperCase());
		const results: string[] = [];
		const runner = createLatestRunner({ delay: 200, run, onResult: (r) => results.push(r) });

		runner.schedule('a');
		await vi.advanceTimersByTimeAsync(100);
		runner.schedule('ab');
		await vi.advanceTimersByTimeAsync(100);
		runner.schedule('abc');
		await vi.advanceTimersByTimeAsync(199);
		expect(run).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(1);
		expect(run).toHaveBeenCalledOnce();
		expect(results).toEqual(['ABC']);
	});

	test('a slow run that is overtaken never reports, even when it finishes last', async () => {
		const results: string[] = [];
		const signals: AbortSignal[] = [];
		const runner = createLatestRunner({
			delay: 0,
			run: (input: { text: string; takes: number }, signal) => {
				signals.push(signal);
				return new Promise<string>((resolve) => setTimeout(() => resolve(input.text), input.takes));
			},
			onResult: (r) => results.push(r)
		});

		runner.schedule({ text: 'old', takes: 500 }, { immediate: true });
		await vi.advanceTimersByTimeAsync(10);
		runner.schedule({ text: 'new', takes: 50 }, { immediate: true });
		await vi.advanceTimersByTimeAsync(1000);

		expect(results).toEqual(['new']);
		expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
	});

	test('immediate runs without waiting for the delay', async () => {
		const results: number[] = [];
		const runner = createLatestRunner({
			delay: 1000,
			run: (n: number) => n,
			onResult: (r) => results.push(r)
		});
		runner.schedule(1, { immediate: true });
		await vi.advanceTimersByTimeAsync(0);
		expect(results).toEqual([1]);
	});

	test('cancel drops what is waiting, and the runner still works afterwards', async () => {
		const results: number[] = [];
		const runner = createLatestRunner({
			delay: 100,
			run: (n: number) => n,
			onResult: (r) => results.push(r)
		});
		runner.schedule(1);
		runner.cancel();
		await vi.advanceTimersByTimeAsync(500);
		expect(results).toEqual([]);

		runner.schedule(2);
		await vi.advanceTimersByTimeAsync(100);
		expect(results).toEqual([2]);
	});
});

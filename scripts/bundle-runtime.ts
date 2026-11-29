// Compiles an entry into one self-contained script, as the interactive runtime is shipped
// (ADR-004, "One bundle, built in CI"). Used by `build-interactive.ts` for the real runtime and
// by the browser tests for a test runtime with fixture components, so both are built alike.
import { build, type Rolldown } from 'vite';

/** The runtime that ships. */
export const runtimeEntry = 'lib/interactive/runtime/index.ts';
/** The runtime the browser tests build, with the fixture registry and components. */
export const testRuntimeEntry = 'lib/interactive/runtime/test-entry.ts';

export async function bundleRuntime(
	entry: string,
	/** For test pages only: the app's `@/` imports. The runtime that ships has none. */
	{ appAliases = false }: { appAliases?: boolean } = {}
): Promise<string> {
	const result = await build({
		configFile: false,
		...(appAliases
			? {
					resolve: { alias: { '@': process.cwd() } },
					define: { 'process.env.NODE_ENV': JSON.stringify('production'), 'process.env': '{}' }
				}
			: {}),
		// The bundle may hold nothing from the environment, so no .env file is read.
		envDir: false,
		// The app's client modules say `'use client'`, which a bundle drops; that isn't worth a warning.
		logLevel: appAliases ? 'error' : 'warn',
		build: {
			write: false,
			minify: true,
			sourcemap: false,
			target: 'es2022',
			lib: { entry, formats: ['iife'], name: 'unicorn' }
		}
	});
	const outputs = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
	const chunks = outputs.flatMap((output) => output.output).filter((file) => file.type === 'chunk');
	if (chunks.length !== 1) throw new Error(`Expected one chunk, got ${chunks.length}`);
	return chunks[0].code;
}

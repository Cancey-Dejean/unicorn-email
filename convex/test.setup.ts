/// <reference types="vite/client" />

// Every Convex function module, for convex-test. Tests and this file are left out, as they
// are by the Convex CLI.
export const modules = import.meta.glob([
	'./**/*.ts',
	'./**/*.js',
	'!./**/*.test.ts',
	'!./**/*.d.ts',
	'!./test.setup.ts'
]);

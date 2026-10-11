import { defineConfig } from 'vitest/config';

// Convex functions run in an edge-like runtime, so their tests do too.
export default defineConfig({
	test: {
		include: ['convex/**/*.test.ts'],
		environment: 'edge-runtime'
	}
});

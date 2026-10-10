import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Design work lives outside src/ and is rendered by the /design routes.
	server: { fs: { allow: ['designs'] } }
});

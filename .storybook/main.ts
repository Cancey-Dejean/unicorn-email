import tailwindcss from '@tailwindcss/vite';
import type { StorybookConfig } from '@storybook/nextjs-vite';

const config: StorybookConfig = {
	stories: ['../components/**/*.stories.tsx'],
	addons: ['@storybook/addon-a11y', '@storybook/addon-themes'],
	framework: { name: '@storybook/nextjs-vite', options: {} },
	staticDirs: ['../public'],
	// Next compiles Tailwind through Turbopack; Storybook runs on Vite, so it needs the Vite plugin.
	viteFinal: (config) => ({ ...config, plugins: [...(config.plugins ?? []), tailwindcss()] })
};

export default config;

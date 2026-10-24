import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { sources } from '@/designs/mock/promotions/sources.generated';
import { CodeEditor } from './code-editor';

const meta = {
	title: 'Composite/CodeEditor',
	component: CodeEditor,
	args: { value: '', onChange: () => {}, language: 'html', label: 'HTML' },
	// Controlled, as in the studio editor: the story keeps the value in state.
	render: function Render(args) {
		const [value, setValue] = useState(args.value);
		return (
			<div className="h-[480px]">
				<CodeEditor {...args} value={value} onChange={setValue} />
			</div>
		);
	}
} satisfies Meta<typeof CodeEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Html: Story = {
	args: { value: sources['autumn-table'].html, language: 'html', label: 'HTML' }
};

export const Css: Story = {
	args: { value: sources['autumn-table'].css, language: 'css', label: 'CSS' }
};

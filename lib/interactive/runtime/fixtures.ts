// Fixture components for the runtime's browser tests, matching `../registry.fixture.ts`. Built
// only into the test bundle (`test-entry.ts`), never into the runtime that ships.
import type { ComponentTable } from './mount';

type CountdownProps = { label: string; note?: string };

export const fixtureComponents: ComponentTable = {
	'countdown@1.0.0': {
		mount(root, props, { report, reducedMotion }) {
			const { label, note } = props as CountdownProps;
			const style = document.createElement('style');
			style.textContent = 'p { color: rgb(0, 128, 0); }';
			const heading = document.createElement('p');
			heading.className = 'label';
			heading.textContent = label;
			const button = document.createElement('button');
			button.textContent = 'Open';
			button.addEventListener('click', () => {
				report('opened');
				report('not-listed');
			});
			root.append(style, heading, button);
			if (note !== undefined) {
				const rich = document.createElement('div');
				rich.className = 'note';
				rich.innerHTML = note;
				root.append(rich);
			}
			root.host.setAttribute('data-motion', reducedMotion ? 'reduced' : 'full');
		}
	},
	'countdown@0.9.0': { mount() {} },
	'broken@1.0.0': {
		mount(root) {
			root.append(document.createElement('p'));
			throw new Error('broken on purpose');
		}
	}
};

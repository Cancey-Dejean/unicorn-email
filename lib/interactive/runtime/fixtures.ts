// Fixture components for the runtime's browser tests, matching `../registry.fixture.ts`. Built
// only into the test bundle (`test-entry.ts`), never into the runtime that ships.
import { exfiltrate } from './hostile';
import type { ComponentTable } from './mount';

type CountdownProps = { label: string; note?: string };

export const fixtureComponents: ComponentTable = {
	'countdown@1.0.0': {
		mount(root, props, { report, navigate, environment, onEnvironment }) {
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
			const link = document.createElement('button');
			link.className = 'visit';
			link.textContent = 'Visit';
			link.addEventListener('click', () => navigate('https://alder-oak.example/sale'));
			root.append(style, heading, button, link);
			if (note !== undefined) {
				const rich = document.createElement('div');
				rich.className = 'note';
				rich.innerHTML = note;
				root.append(rich);
			}
			const show = ({ theme, reducedMotion }: { theme: string; reducedMotion: boolean }) =>
				root.host.setAttribute(
					'data-environment',
					`${theme} ${reducedMotion ? 'reduced' : 'full'}`
				);
			show(environment());
			onEnvironment(show);
		}
	},
	'countdown@0.9.0': { mount() {} },
	'exfiltrate@1.0.0': exfiltrate,
	'broken@1.0.0': {
		mount(root) {
			root.append(document.createElement('p'));
			throw new Error('broken on purpose');
		}
	}
};

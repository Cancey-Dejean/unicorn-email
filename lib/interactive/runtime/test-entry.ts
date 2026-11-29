// The runtime as the browser tests build it: the real `mountAll` with the fixture registry and
// fixture components. Engagement events are written to `data-engagement` so tests can read them.
// Never built into the bundle that ships (`scripts/build-interactive.ts` builds `index.ts`).
import { fixtureRegistry } from '../registry.fixture';
import { fixtureComponents } from './fixtures';
import { mountAll } from './mount';

const root = document.documentElement;
let state = 'refused';
try {
	const result = mountAll({
		document,
		registry: fixtureRegistry,
		components: fixtureComponents,
		onEngagement: (event) => {
			root.dataset.engagement = `${root.dataset.engagement ?? ''}${event};`;
		},
		reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
	});
	state = result.state;
	root.dataset.unicornResult = JSON.stringify(result);
} finally {
	root.dataset.unicornRuntime = state;
}

// The runtime as the browser tests build it: the real `mountAll` with the fixture registry and
// fixture components. Engagement events are also written to `data-engagement` so tests can read
// them without a parent page.
// Never built into the bundle that ships (`scripts/build-interactive.ts` builds `index.ts`).
import { fixtureRegistry } from '../registry.fixture';
import { fixtureComponents } from './fixtures';
import { connectFrameHost } from './host';
import { mountAll } from './mount';

const root = document.documentElement;
const host = connectFrameHost(window);
let state = 'refused';
try {
	const result = mountAll({
		document,
		registry: fixtureRegistry,
		components: fixtureComponents,
		host: {
			...host,
			engagement: (event) => {
				root.dataset.engagement = `${root.dataset.engagement ?? ''}${event};`;
				host.engagement(event);
			}
		}
	});
	state = result.state;
	root.dataset.unicornResult = JSON.stringify(result);
} finally {
	root.dataset.unicornRuntime = state;
}

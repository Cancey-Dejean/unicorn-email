// The runtime as the browser tests build it: the real `mountAll` with the registry and its
// components, plus the fixture registry and components. Engagement events are also written to
// `data-engagement` so tests can read them without a parent page, and every CSP violation in the
// frame to `data-violations`, as the effective directive and what it blocked.
// Never built into the bundle that ships (`scripts/build-interactive.ts` builds `index.ts`).
import { registry } from '../registry';
import { fixtureRegistry } from '../registry.fixture';
import { components } from './components';
import { fixtureComponents } from './fixtures';
import { connectFrameHost } from './host';
import { lockDown } from './lockdown';
import { mountAll, type MountResult } from './mount';
import { isPreviewDocument, reportToStudio } from './preview';

const root = document.documentElement;
const violations: string[] = [];
// Before anything mounts, so nothing a component does is missed. `securitypolicyviolation` is
// composed, so violations inside shadow roots reach the window too.
window.addEventListener('securitypolicyviolation', (event) => {
	violations.push(`${event.effectiveDirective} ${event.blockedURI}`);
	root.dataset.violations = JSON.stringify(violations);
});
lockDown(window);
const preview = isPreviewDocument(document);
const host = connectFrameHost(window, { preview });
let result: MountResult = { state: 'refused', reason: 'The runtime didn’t start' };
let state = 'refused';
try {
	result = mountAll({
		document,
		registry: [...registry, ...fixtureRegistry],
		components: { ...components, ...fixtureComponents },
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
	if (preview) reportToStudio(window, host, result);
}

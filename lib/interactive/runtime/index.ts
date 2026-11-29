// The interactive runtime (ADR-004): the one script that runs in an interactive promotion's frame,
// on the third origin. It is built in CI into a single bundle whose hash the frame's CSP allows,
// so nothing else can run there.
//
// It mounts the registry's components into the document's `<unicorn-slot>` elements, from the
// manifest the frames server put in `<head>`, and marks the document with the outcome:
// `data-unicorn-runtime` is `mounted` or `refused`. The postMessage bridge comes next (issue 76).
import { registry } from '../registry';
import { components } from './components';
import { mountAll } from './mount';

let state = 'refused';
try {
	state = mountAll({
		document,
		registry,
		components,
		// Engagement reaches the app over the bridge, which isn't built yet.
		onEngagement: () => {},
		reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
	}).state;
} finally {
	document.documentElement.dataset.unicornRuntime = state;
}

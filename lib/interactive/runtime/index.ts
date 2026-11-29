// The interactive runtime (ADR-004): the one script that runs in an interactive promotion's frame,
// on the third origin. It is built in CI into a single bundle whose hash the frame's CSP allows,
// so nothing else can run there.
//
// It removes what CSP can't control (`lockdown.ts`), connects the bridge to the app, mounts the registry's components into the document's
// `<unicorn-slot>` elements from the manifest the frames server put in `<head>`, and marks the
// document with the outcome: `data-unicorn-runtime` is `mounted` or `refused`.
import { registry } from '../registry';
import { components } from './components';
import { connectFrameHost } from './host';
import { lockDown } from './lockdown';
import { mountAll } from './mount';

let state = 'refused';
try {
	lockDown(window);
	state = mountAll({ document, registry, components, host: connectFrameHost(window) }).state;
} finally {
	document.documentElement.dataset.unicornRuntime = state;
}

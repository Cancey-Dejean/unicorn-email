// The interactive runtime (ADR-004): the one script that runs in an interactive promotion's frame,
// on the third origin. It is built in CI into a single bundle whose hash the frame's CSP allows,
// so nothing else can run there.
//
// It removes what CSP can't control (`lockdown.ts`), connects the bridge to the app, mounts the
// registry's components into the document's `<unicorn-slot>` elements from the manifest the
// frames server put in `<head>`, and marks the document with the outcome: `data-unicorn-runtime`
// is `mounted` or `refused`. In a studio preview (issue 77) it also tells the studio the outcome
// and outlines the components (`preview.ts`).
import { registry } from '../registry';
import { components } from './components';
import { connectFrameHost, type FrameHost } from './host';
import { lockDown } from './lockdown';
import { mountAll, type MountResult } from './mount';
import { isPreviewDocument, reportToStudio } from './preview';

let state = 'refused';
let result: MountResult = { state: 'refused', reason: 'The runtime didn’t start' };
let host: FrameHost | null = null;
const preview = isPreviewDocument(document);
try {
	lockDown(window);
	host = connectFrameHost(window, { preview });
	result = mountAll({ document, registry, components, host });
	state = result.state;
} finally {
	document.documentElement.dataset.unicornRuntime = state;
	if (preview && host !== null) reportToStudio(window, host, result);
}

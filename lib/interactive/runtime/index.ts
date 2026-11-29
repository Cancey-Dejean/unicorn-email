// The interactive runtime (ADR-004): the one script that runs in an interactive promotion's frame,
// on the third origin. It is built in CI into a single bundle whose hash the frame's CSP allows,
// so nothing else can run there.
//
// For now it only marks the document as started, so tests can tell the script ran. Issue 76 adds
// mounting components from the registry into the document's `<unicorn-slot>` elements, and the
// postMessage bridge.
document.documentElement.dataset.unicornRuntime = 'started';

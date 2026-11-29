// The parent page's script in the bridge tests: the app's real `connectAppHost`, connected to the
// promotion's frame, recording what it accepts in `window.bridge` instead of acting on it.
import { connectAppHost } from '../../lib/interactive/app-host';

const log = {
	heights: [] as number[],
	navigations: [] as string[],
	engagements: [] as string[],
	left: false,
	received: [] as unknown[]
};
const iframe = document.querySelector<HTMLIFrameElement>('iframe[name="promotion"]')!;
// Everything the frame posts, before the app's checks, so tests can see what it tried.
window.addEventListener('message', (event) => {
	if (event.source === iframe.contentWindow) log.received.push(event.data);
});
const host = connectAppHost({
	window,
	iframe,
	onHeight: (height) => log.heights.push(height),
	onNavigate: (url) => log.navigations.push(url),
	onEngagement: (event) => log.engagements.push(event),
	onLeft: () => {
		log.left = true;
	}
});
Object.assign(window, { bridge: log, bridgeHost: host });

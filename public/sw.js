// The app's one service worker. It used to be push-sw.js (issue 71); the installable app
// (issue 73) added the rest.
//
// Browser notifications: shows the notice the server pushes, a publisher and a promotion's name,
// and opens it in the inbox when clicked.
//
// Offline (issue 73): keeps the last copy of the inbox page and the app's own scripts, styles and
// fonts, so the inbox still opens with no connection. The promotions themselves, and changes made
// offline, are kept by the page in IndexedDB (lib/offline/store.ts), not here. Nothing from
// another origin is cached, and only the inbox page is: the page wipes both caches on sign-out.

const pages = 'unicorn-pages';
const statics = 'unicorn-static';
/** Enough for a few releases of the app's files; the oldest go first. */
const maxStatics = 400;
// The dev server rebuilds files under the same names, so there it always asks the network first.
// Reloading offline only works in a production build (`vp run build`, `next start`): in dev, the
// page doesn't hydrate without the dev server's hot-reload socket.
const dev = self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1';

self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim());
});

const isStatic = (url) =>
	url.pathname.startsWith('/_next/static/') ||
	url.pathname.startsWith('/icons/') ||
	url.pathname === '/icon.svg' ||
	url.pathname === '/manifest.webmanifest';

const isInbox = (url) => url.pathname === '/inbox' || url.pathname.startsWith('/inbox/');

async function trim(cache) {
	const keys = await cache.keys();
	await Promise.all(
		keys.slice(0, Math.max(0, keys.length - maxStatics)).map((k) => cache.delete(k))
	);
}

async function fromNetworkFirst(request, cacheName) {
	const cache = await caches.open(cacheName);
	try {
		const response = await fetch(request);
		if (response.ok && response.type === 'basic') {
			await cache.put(request, response.clone());
			if (cacheName === statics) await trim(cache);
		}
		return response;
	} catch (error) {
		const cached = await cache.match(request);
		if (cached) return cached;
		throw error;
	}
}

async function fromCacheFirst(request) {
	const cache = await caches.open(statics);
	const cached = await cache.match(request);
	if (cached) return cached;
	return fromNetworkFirst(request, statics);
}

/**
 * The inbox page from the network, keeping the latest copy of /inbox. Offline, /inbox comes from
 * that copy, and anything under it goes to /inbox, where the offline inbox opens what's kept.
 */
async function inboxPage(request, url) {
	const cache = await caches.open(pages);
	try {
		const response = await fetch(request);
		// A signed-out visit is redirected to sign in: that page isn't the inbox, so it isn't kept.
		if (url.pathname === '/inbox' && response.ok && !response.redirected) {
			await cache.put('/inbox', response.clone());
		}
		return response;
	} catch (error) {
		const cached = await cache.match('/inbox');
		if (!cached) throw error;
		return url.pathname === '/inbox' ? cached : Response.redirect('/inbox', 302);
	}
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	if (request.mode === 'navigate') {
		if (isInbox(url)) event.respondWith(inboxPage(request, url));
		return;
	}
	if (!isStatic(url)) return;
	event.respondWith(
		dev || !url.pathname.startsWith('/_next/static/')
			? fromNetworkFirst(request, statics)
			: fromCacheFirst(request)
	);
});

self.addEventListener('push', (event) => {
	let notice;
	try {
		notice = event.data ? event.data.json() : null;
	} catch {
		notice = null;
	}
	if (!notice || typeof notice.title !== 'string') return;
	event.waitUntil(
		self.registration.showNotification(notice.title, {
			body: typeof notice.body === 'string' ? notice.body : '',
			tag: typeof notice.tag === 'string' ? notice.tag : undefined,
			icon: '/icon.svg',
			data: { path: typeof notice.path === 'string' ? notice.path : '/inbox' }
		})
	);
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const path = event.notification.data && event.notification.data.path;
	// Only somewhere in the inbox, on this site.
	const target = new URL(
		typeof path === 'string' && path.startsWith('/inbox') ? path : '/inbox',
		self.location.origin
	);
	event.waitUntil(
		self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
			const open = windows.find((w) => new URL(w.url).origin === target.origin);
			if (open) return open.navigate(target.href).then((w) => (w ?? open).focus());
			return self.clients.openWindow(target.href);
		})
	);
});

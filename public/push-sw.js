// Browser notifications (issue 71): shows the notice the server pushes, a publisher and a
// promotion's name, and opens it in the inbox when clicked. Nothing is cached here; the
// installable app (issue 73) may grow this worker later.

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

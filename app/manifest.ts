import type { MetadataRoute } from 'next';

// Makes Unicorn Email installable (issue 73): it opens on the inbox, in a window of its own.
// The service worker (public/sw.js) keeps what it needs to open offline.
export default function manifest(): MetadataRoute.Manifest {
	return {
		id: '/inbox',
		name: 'Unicorn Email',
		short_name: 'Unicorn Email',
		description: 'Promotional email, kept out of your inbox.',
		start_url: '/inbox',
		scope: '/',
		display: 'standalone',
		background_color: '#ffffff',
		theme_color: '#171717',
		categories: ['shopping', 'lifestyle'],
		icons: [
			{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
			{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
			{ src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
		]
	};
}

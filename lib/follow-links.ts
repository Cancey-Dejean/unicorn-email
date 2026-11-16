// Follow links and the follow button (issue 68, design 20 option 2). A publisher's link opens
// `/f/<slug>`, a page whose only job is following. The button for their website is a plain link
// styled inline: no script of ours runs on their site.

/** The follow page's path for a publisher. */
export const followPath = (slug: string) => `/f/${encodeURIComponent(slug)}`;

const escapeHtml = (text: string) =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');

/** The follow button's HTML, to paste into a website. `url` is the follow link. */
export function followButtonCode(url: string, name: string) {
	const style =
		'display:inline-block;padding:10px 16px;border-radius:8px;background:#111;color:#fff;font:500 14px/1.2 system-ui,sans-serif;text-decoration:none';
	return `<a href="${escapeHtml(url)}" style="${style}">Follow ${escapeHtml(name)}</a>`;
}

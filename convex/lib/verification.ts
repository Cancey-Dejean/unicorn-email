// Publisher verification (issue 65, design 16): a publisher proves they own their website with a
// TXT record on its domain or a meta tag on its home page, then an admin decides. These helpers
// are pure, so the action that looks the proof up and the tests share them.

/** The name of the meta tag and the prefix of the TXT record's value. */
export const verificationName = 'unicorn-email-verify';

/** The TXT record's value for a code. */
export const recordValue = (token: string) => `${verificationName}=${token}`;

/** The meta tag for a code, to put in the home page's `<head>`. */
export const metaTag = (token: string) => `<meta name="${verificationName}" content="${token}">`;

/** A new code: 16 random hex characters. */
export function newToken() {
	const bytes = new Uint8Array(8);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const hostname = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * The domain to verify for a website, without `www.`, or null when it isn't a public https or
 * http website on a domain name: no IP addresses, ports, localhost or single-label names.
 */
export function domainOf(website: string | undefined): string | null {
	if (!website) return null;
	let url: URL;
	try {
		url = new URL(
			/^[a-z][a-z0-9+.-]*:/i.test(website.trim()) ? website.trim() : `https://${website.trim()}`
		);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
	if (url.port || url.username || url.password) return null;
	const host = url.hostname
		.toLowerCase()
		.replace(/\.$/, '')
		.replace(/^www\./, '');
	return hostname.test(host) ? host : null;
}

/**
 * Whether a DNS-over-HTTPS JSON answer has the code among the domain's TXT records. A long TXT
 * record comes back as quoted pieces, `"abc" "def"`, which are joined first.
 */
export function txtHasToken(answer: unknown, token: string): boolean {
	const records = (answer as { Answer?: { type?: number; data?: unknown }[] })?.Answer;
	if (!Array.isArray(records)) return false;
	const wanted = recordValue(token);
	return records.some(
		(record) =>
			record.type === 16 &&
			typeof record.data === 'string' &&
			record.data.replace(/"\s+"/g, '').replace(/^"|"$/g, '').trim() === wanted
	);
}

/** Whether a home page has the meta tag, with its attributes in either order and either quotes. */
export function htmlHasToken(html: string, token: string): boolean {
	for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
		const attribute = (name: string) =>
			new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);
		const name = attribute('name');
		const content = attribute('content');
		if (!name || !content) continue;
		if ((name[1] ?? name[2] ?? name[3]).trim().toLowerCase() !== verificationName) continue;
		if ((content[1] ?? content[2] ?? content[3]).trim() === token) return true;
	}
	return false;
}

import { parseFragment, serialize, type DefaultTreeAdapterMap } from 'parse5';
import { sanitizeStyleAttribute } from './css';
import {
	allowedTags,
	droppedWithContent,
	elementAttributes,
	globalAttributes,
	urlAttributes
} from './policy';
import { nowhere, type Place, type Removal } from './removal';
import { isAllowedUrl, srcsetUrls } from './urls';

type ParentNode = DefaultTreeAdapterMap['parentNode'];
type ChildNode = DefaultTreeAdapterMap['childNode'];
type Element = DefaultTreeAdapterMap['element'];

const htmlNamespace = 'http://www.w3.org/1999/xhtml';

/**
 * Sanitizes a promotion's body markup. It is parsed as the browser parses it (parse5 follows
 * the HTML standard), filtered against the policy as a tree, and written out again, so what is
 * stored is exactly what was checked.
 */
export function sanitizeFragment(html: string): { html: string; removed: Removal[] } {
	const removed: Removal[] = [];
	const fragment = parseFragment(html, { sourceCodeLocationInfo: true });
	cleanChildren(fragment, removed);
	return { html: serialize(fragment), removed };
}

function cleanChildren(parent: ParentNode, removed: Removal[]) {
	const kept: ChildNode[] = [];
	for (const node of parent.childNodes) {
		if (node.nodeName === '#text') {
			kept.push(node);
			continue;
		}
		// Comments and doctypes go without a word: they never show.
		if (!('tagName' in node)) continue;

		const name = node.tagName;
		const location = node.sourceCodeLocation;
		// The whole element for one removed with its content; its start tag otherwise.
		const whole: Place = location
			? { line: location.startLine, from: location.startOffset, to: location.endOffset }
			: nowhere;
		const startTag: Place = location?.startTag
			? {
					line: location.startTag.startLine,
					from: location.startTag.startOffset,
					to: location.startTag.endOffset
				}
			: whole;
		if (node.namespaceURI !== htmlNamespace || droppedWithContent.has(name)) {
			removed.push({
				where: 'html',
				kind: 'markup',
				...whole,
				what: `<${name}>`,
				reason: droppedReason(name)
			});
			continue;
		}
		cleanChildren(node, removed);
		if (!allowedTags.has(name)) {
			removed.push({
				where: 'html',
				kind: 'markup',
				...startTag,
				what: `<${name}>`,
				reason: `${unwrappedReason(name)}; its text is kept`
			});
			for (const child of node.childNodes) {
				child.parentNode = parent;
				kept.push(child);
			}
			continue;
		}
		cleanAttributes(node, startTag, removed);
		keepLeadingNewline(node);
		kept.push(node);
	}
	parent.childNodes = kept;
}

function cleanAttributes(element: Element, tagPlace: Place, removed: Removal[]) {
	const tag = element.tagName;
	const allowedHere = elementAttributes[tag];

	const kept: Element['attrs'] = [];
	for (const attribute of element.attrs) {
		const { name, value } = attribute;
		const at = element.sourceCodeLocation?.attrs?.[name];
		const place: Place = at
			? { line: at.startLine, from: at.startOffset, to: at.endOffset }
			: tagPlace;
		const remove = (what: string, reason: string, kind: Removal['kind'] = 'markup') =>
			removed.push({ where: 'html', kind, ...place, what: `${what} on <${tag}>`, reason });
		if (attribute.namespace || name.startsWith('on')) {
			remove(
				name,
				name.startsWith('on') ? 'event handlers can’t run in a promotion' : 'not allowed'
			);
			continue;
		}
		// The sanitizer sets these on links itself, below.
		if (tag === 'a' && (name === 'rel' || name === 'target')) continue;
		const allowed =
			globalAttributes.has(name) ||
			allowedHere?.has(name) ||
			/^aria-[a-z]+$/.test(name) ||
			/^data-[\w.-]+$/.test(name);
		if (!allowed) {
			remove(name, `the ${name} attribute isn’t allowed here`);
			continue;
		}

		const urlKind = urlAttributes[name];
		if (urlKind && !isAllowedUrl(value, urlKind)) {
			remove(
				name,
				urlKind === 'link'
					? 'links must be absolute https: URLs'
					: 'images must be https: URLs or data: images',
				urlKind
			);
			continue;
		}
		if (name === 'srcset' && !srcsetUrls(value).every((url) => isAllowedUrl(url, 'image'))) {
			remove(name, 'every image in a srcset must be an https: URL or a data: image', 'image');
			continue;
		}
		if (name === 'style') {
			const result = sanitizeStyleAttribute(value, place);
			removed.push(...result.removed);
			if (result.style) kept.push({ name, value: result.style });
			continue;
		}
		kept.push({ name, value });
	}

	// Links open in a new tab (the frame's <base target="_blank">), without a way back to the
	// promotion and without telling the destination where they came from.
	if (tag === 'a' && kept.some((attribute) => attribute.name === 'href')) {
		kept.push({ name: 'rel', value: 'noopener noreferrer' });
	}
	element.attrs = kept;
}

/**
 * The parser drops one newline straight after `<pre>`, and the serializer doesn't put it back,
 * so a `<pre>` whose text starts with a newline would lose one on every pass.
 */
function keepLeadingNewline(element: Element) {
	const first = element.childNodes[0];
	if (element.tagName !== 'pre' || !first || !('value' in first) || first.nodeName !== '#text') {
		return;
	}
	if (first.value.startsWith('\n')) first.value = `\n${first.value}`;
}

function droppedReason(name: string): string {
	switch (name) {
		case 'script':
		case 'noscript':
			return 'scripts can’t run in a promotion';
		case 'style':
			return 'styles belong in the CSS tab';
		case 'iframe':
		case 'frame':
		case 'frameset':
		case 'object':
		case 'embed':
		case 'applet':
		case 'portal':
		case 'fencedframe':
			return 'embedded pages and plugins aren’t allowed';
		case 'input':
		case 'button':
		case 'select':
		case 'option':
		case 'optgroup':
		case 'datalist':
		case 'textarea':
		case 'output':
			return 'forms and form controls aren’t allowed';
		case 'svg':
		case 'math':
			return 'inline SVG and MathML aren’t allowed; use an image instead';
		case 'video':
		case 'audio':
		case 'track':
			return 'video and audio aren’t supported';
		default:
			return `<${name}> isn’t allowed`;
	}
}

function unwrappedReason(name: string): string {
	if (name === 'form' || name === 'label' || name === 'fieldset' || name === 'legend') {
		return 'forms aren’t allowed';
	}
	return `<${name}> isn’t allowed`;
}

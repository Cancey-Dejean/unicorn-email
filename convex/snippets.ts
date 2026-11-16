import { ConvexError, v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { mutation, query, type MutationCtx } from './_generated/server';
import { requirePublisherMember } from './lib/auth';
import { spendRate } from './lib/rateLimits';
import { maxNameLength, maxSnippetLength, maxSnippets } from './lib/templateLimits';

// Snippets (issue 70, design 22): named pieces of HTML a publisher's members insert in any of
// their promotions from the editor's Snippets sheet. Inserting copies the HTML into the draft,
// where autosave and the prepublish checks treat it like anything typed; so changing or deleting
// a snippet never touches a promotion. Members of the publisher only.

function checkName(name: string) {
	const trimmed = name.trim();
	if (!trimmed || trimmed.length > maxNameLength) {
		throw new ConvexError({ code: 'INVALID_NAME', max: maxNameLength });
	}
	return trimmed;
}

function checkHtml(html: string) {
	if (!html.trim() || html.length > maxSnippetLength) {
		throw new ConvexError({ code: 'INVALID_HTML', max: maxSnippetLength });
	}
	return html;
}

async function ownSnippet(ctx: MutationCtx, snippetId: Id<'snippets'>) {
	const snippet = await ctx.db.get(snippetId);
	if (snippet === null) throw new ConvexError({ code: 'NOT_FOUND' });
	return snippet;
}

/** The publisher's snippets, most recently changed first. */
export const list = query({
	args: { publisherId: v.id('publishers') },
	returns: v.array(
		v.object({ _id: v.id('snippets'), name: v.string(), html: v.string(), updatedAt: v.number() })
	),
	handler: async (ctx, { publisherId }) => {
		await requirePublisherMember(ctx, publisherId);
		const snippets = await ctx.db
			.query('snippets')
			.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
			.collect();
		return snippets
			.sort((a, b) => b.updatedAt - a.updatedAt)
			.map(({ _id, name, html, updatedAt }) => ({ _id, name, html, updatedAt }));
	}
});

/** Saves HTML, usually what was selected in the editor, as a new snippet. */
export const create = mutation({
	args: { publisherId: v.id('publishers'), name: v.string(), html: v.string() },
	returns: v.id('snippets'),
	handler: async (ctx, { publisherId, ...args }) => {
		const { user } = await requirePublisherMember(ctx, publisherId);
		const name = checkName(args.name);
		const html = checkHtml(args.html);
		const count = (
			await ctx.db
				.query('snippets')
				.withIndex('by_publisher', (q) => q.eq('publisherId', publisherId))
				.collect()
		).length;
		if (count >= maxSnippets) throw new ConvexError({ code: 'TOO_MANY', limit: maxSnippets });
		await spendRate(ctx, 'createTemplate', user._id);
		return await ctx.db.insert('snippets', {
			publisherId,
			name,
			html,
			createdBy: user._id,
			updatedAt: Date.now()
		});
	}
});

/** Renames a snippet. */
export const rename = mutation({
	args: { snippetId: v.id('snippets'), name: v.string() },
	returns: v.null(),
	handler: async (ctx, { snippetId, name }) => {
		const snippet = await ownSnippet(ctx, snippetId);
		await requirePublisherMember(ctx, snippet.publisherId);
		await ctx.db.patch(snippetId, { name: checkName(name), updatedAt: Date.now() });
		return null;
	}
});

/** Deletes a snippet. Promotions it was inserted in keep their copy. */
export const remove = mutation({
	args: { snippetId: v.id('snippets') },
	returns: v.null(),
	handler: async (ctx, { snippetId }) => {
		const snippet = await ownSnippet(ctx, snippetId);
		await requirePublisherMember(ctx, snippet.publisherId);
		await ctx.db.delete(snippetId);
		return null;
	}
});

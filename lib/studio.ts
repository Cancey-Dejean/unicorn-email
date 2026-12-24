// Studio URLs and shared types (issues 42 and 140).
import type { FunctionReturnType } from 'convex/server';
import type { api } from '@/convex/_generated/api';

/** The editor for a template or a promotion's draft. */
export const editorHref = (templateId: string) => `/studio/templates/${templateId}`;

/** The studio dashboard, where the editor's Back goes. */
export const studioHref = '/studio';

/** New promotion (issue 70), optionally opening on one of the publisher's templates. */
export const newPromotionHref = (templateId?: string) =>
	templateId ? `/studio/new?${new URLSearchParams({ template: templateId })}` : '/studio/new';

/** The studio's Series page (issue 79), with one of them open. */
export const seriesHref = (seriesId: string) =>
	`/studio/series?${new URLSearchParams({ open: seriesId })}`;

/** The studio's Plan page (issue 78). */
export const planHref = '/studio/plan';

/**
 * The studio's pages, in the order the header shows them. Plan is left out while plans are
 * switched off.
 */
export const studioSurfaces = [
	{ title: 'Dashboard', href: '/studio' },
	{ title: 'Promotions', href: '/studio/promotions' },
	{ title: 'Series', href: '/studio/series' },
	{ title: 'Templates', href: '/studio/templates' },
	{ title: 'Assets', href: '/studio/assets' },
	{ title: 'Topics', href: '/studio/topics' },
	{ title: 'Verification', href: '/studio/verification' },
	{ title: 'Standing', href: '/studio/standing' },
	{ title: 'Team', href: '/studio/team' },
	{ title: 'Plan', href: planHref }
] as const;

export type StudioPromotion = FunctionReturnType<typeof api.studio.promotions>[number];
export type PublicationStatus = StudioPromotion['status'];
export type GalleryTemplate = FunctionReturnType<typeof api.templates.gallery>[number];
export type StudioAsset = FunctionReturnType<typeof api.assets.list>[number];

/**
 * Where uploaded assets are served (the Convex site URL), as in their URLs. The checks use it to
 * find uses of the publisher's images.
 */
export const assetOrigin =
	process.env.NEXT_PUBLIC_CONVEX_SITE_URL ??
	process.env.NEXT_PUBLIC_CONVEX_URL?.replace(/\.convex\.cloud\/?$/, '.convex.site') ??
	'';

/** "1,284". */
export const formatCount = (n: number) => n.toLocaleString('en-US');

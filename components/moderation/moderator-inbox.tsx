'use client';

// The Moderator inbox at `/moderation`, from the chosen design (38, "Works like your inbox" with
// tabs). A brand's reports follow the brand picked in the sidebar's switcher; Unicorn Email's
// moderators and admins see all brands. Only someone who does both gets the tabs between them.
import { useConvexAuth, useQuery } from 'convex/react';
import { useState, useSyncExternalStore } from 'react';
import { SiteHeader } from '@/components/site-header';
import { useStudioPublisher } from '@/components/studio/lists/use-studio-publisher';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/convex/_generated/api';
import { BrandCases } from './brand-cases';
import { SiteQueue } from './site-queue';

type Scope = 'brand' | 'site';

const noChange = () => () => {};
/** `/moderation#brand`, as the email about a new case links to. */
const useForBrand = () =>
	useSyncExternalStore(
		noChange,
		() => window.location.hash === '#brand',
		() => false
	);

export function ModeratorInbox({
	brand,
	site,
	superAdmin
}: {
	/** Answers reports for a brand. */
	brand: boolean;
	/** Decides for all brands. */
	site: boolean;
	/** Also decides appeals and verification. */
	superAdmin: boolean;
}) {
	const { isAuthenticated } = useConvexAuth();
	const forBrand = useForBrand();
	const [chosen, setChosen] = useState<Scope | null>(null);
	const scope: Scope =
		brand && site ? (chosen ?? (forBrand ? 'brand' : 'site')) : site ? 'site' : 'brand';
	return (
		<>
			<SiteHeader title="Moderator">
				{brand && site && isAuthenticated ? <ScopeTabs scope={scope} onScope={setChosen} /> : null}
			</SiteHeader>
			{!isAuthenticated ? null : scope === 'site' ? (
				<SiteQueue superAdmin={superAdmin} />
			) : (
				<BrandCases />
			)}
		</>
	);
}

function ScopeTabs({ scope, onScope }: { scope: Scope; onScope: (scope: Scope) => void }) {
	const publisher = useStudioPublisher();
	const brand = useQuery(
		api.moderation.waiting,
		publisher ? { publisherId: publisher._id } : 'skip'
	);
	const site = useQuery(api.admin.queue)?.length;
	return (
		<Tabs value={scope} onValueChange={(value) => onScope(value as Scope)}>
			<TabsList aria-label="Whose reports">
				<TabsTrigger value="brand">
					Your brand <span className="text-muted-foreground tabular-nums">{brand}</span>
				</TabsTrigger>
				<TabsTrigger value="site">
					All brands <span className="text-muted-foreground tabular-nums">{site}</span>
				</TabsTrigger>
			</TabsList>
		</Tabs>
	);
}

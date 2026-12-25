'use client';

import { useQuery } from 'convex/react';
import { ShieldCheckIcon } from 'lucide-react';
import { useStudioPublisher } from '@/components/studio/lists/use-studio-publisher';
import { api } from '@/convex/_generated/api';

/** Moderator in the sidebar, with a dot while the brand you're working as has reports waiting. */
export function ModeratorIcon({ brand }: { brand: boolean }) {
	const publisher = useStudioPublisher(brand);
	const waiting = useQuery(
		api.moderation.waiting,
		publisher ? { publisherId: publisher._id } : 'skip'
	);
	return (
		<span className="relative shrink-0">
			<ShieldCheckIcon className="size-4" />
			{waiting ? (
				<span className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-destructive ring-2 ring-sidebar">
					<span className="sr-only">Reports waiting:</span>
				</span>
			) : null}
		</span>
	);
}

'use client';

// Which inbox to show (issue 73): with a connection, the live one once Convex has the caller's
// token, keeping this device's offline copy in step; without one, the offline inbox, which needs
// neither the server nor a token.
import { useConvexAuth } from 'convex/react';
import { useOnline } from '@/lib/offline/connection';
import { InboxList } from '../inbox-list';
import { OfflineInbox } from './offline-inbox';
import { OfflineSync } from './sync';

export function InboxGate({ loading }: { loading: React.ReactNode }) {
	const online = useOnline();
	const { isAuthenticated } = useConvexAuth();
	if (!online) return <OfflineInbox />;
	if (!isAuthenticated) return loading;
	return (
		<>
			<OfflineSync />
			<InboxList />
		</>
	);
}

/** The reading pane's route steps aside offline: the offline inbox opens it from this device. */
export function WhenOnline({ children }: { children: React.ReactNode }) {
	return useOnline() ? children : null;
}

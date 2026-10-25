'use client';

import { useEffect } from 'react';
import { inboxError, StateMessage } from '@/components/inbox/states';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';

export default function InboxError({ error, retry }: { error: unknown; retry: () => void }) {
	useEffect(() => console.error(error), [error]);
	return (
		<>
			<SiteHeader title="Inbox" />
			<StateMessage words={inboxError} error>
				<Button onClick={() => retry()}>Try again</Button>
			</StateMessage>
		</>
	);
}

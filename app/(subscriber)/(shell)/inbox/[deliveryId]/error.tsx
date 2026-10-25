'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { PaneSheet } from '@/components/inbox/reading-pane';
import { readerError, StateMessage } from '@/components/inbox/states';
import { Button } from '@/components/ui/button';
import { inboxHref, viewFrom } from '@/lib/inbox';

export default function ReadingPaneError({ error, retry }: { error: unknown; retry: () => void }) {
	const view = viewFrom(useSearchParams());
	useEffect(() => console.error(error), [error]);
	return (
		<PaneSheet title={readerError.title}>
			<StateMessage words={readerError} error>
				<Button onClick={() => retry()}>Try again</Button>
				<Button
					variant="link"
					nativeButton={false}
					render={<Link href={inboxHref(view)} scroll={false} />}
				>
					Back to Inbox
				</Button>
			</StateMessage>
		</PaneSheet>
	);
}

'use client';

import { ConvexError } from 'convex/values';
import { CircleAlertIcon } from 'lucide-react';
import { useEffect } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { EditorUnavailable } from '@/components/studio/template-editor';
import { Button } from '@/components/ui/button';

const unavailable = new Set(['NOT_FOUND', 'FORBIDDEN']);

export default function TemplateEditorError({
	error,
	retry
}: {
	error: unknown;
	retry: () => void;
}) {
	useEffect(() => console.error(error), [error]);
	const code =
		error instanceof ConvexError && typeof error.data === 'object' && error.data
			? (error.data as { code?: string }).code
			: undefined;
	if (code && unavailable.has(code)) return <EditorUnavailable />;
	return (
		<div className="flex h-svh flex-col bg-background">
			<StateMessage
				error
				words={{
					icon: CircleAlertIcon,
					title: 'The editor couldn’t open',
					description: 'Something went wrong loading this template. Your saved work is safe.'
				}}
			>
				<Button onClick={() => retry()}>Try again</Button>
			</StateMessage>
		</div>
	);
}

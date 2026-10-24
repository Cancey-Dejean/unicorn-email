'use client';

// Shown when someone else saved the same draft first. Nothing is overwritten silently.
import { UsersIcon } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { Editor } from './editor-state';

export function ConflictBanner({ editor }: { editor: Editor }) {
	if (editor.save !== 'conflict') return null;
	return (
		<Alert className="rounded-none border-x-0 border-t-0 bg-amber-50 dark:bg-amber-950/40">
			<UsersIcon />
			<AlertTitle>Priya N. saved a newer version 2 minutes ago</AlertTitle>
			<AlertDescription>
				Your changes are kept here but have not been saved. Choose which version to continue from.
			</AlertDescription>
			<AlertAction className="flex gap-2">
				<Button variant="ghost" size="sm">
					Compare
				</Button>
				<Button variant="outline" size="sm" onClick={() => editor.setSave('saved')}>
					Load theirs
				</Button>
				<Button size="sm" onClick={() => editor.setSave('saved')}>
					Keep mine
				</Button>
			</AlertAction>
		</Alert>
	);
}

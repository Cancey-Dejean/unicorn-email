'use client';

// Continue for the persona choice. A subscriber is done here; a publisher goes on to apply.
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { AuthFlow } from './auth-flow';

export function PersonaContinue({ flow, className }: { flow: AuthFlow; className?: string }) {
	return (
		<div className={cn('grid gap-2', className)}>
			<Button disabled={!flow.persona} onClick={() => flow.continue()}>
				{flow.persona === 'subscriber' ? 'Go to my inbox' : 'Continue'}
			</Button>
			<p className="text-center text-xs text-muted-foreground">
				Publishers get an inbox too, and you can apply to publish later.
			</p>
		</div>
	);
}

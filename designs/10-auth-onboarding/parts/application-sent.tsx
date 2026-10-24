// After applying: what happens next, and something to do in the meantime.
import { CircleCheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { stepHeading, type AuthFlow } from './auth-flow';

export function ApplicationSent({ flow }: { flow: AuthFlow }) {
	return (
		// Not an <output>: focus moves to the heading (#100), and a live region would read it twice.
		<div className="grid gap-4">
			<CircleCheckIcon
				aria-hidden="true"
				className="size-8 text-emerald-700 dark:text-emerald-400"
			/>
			<div className="grid gap-1">
				<h1 {...stepHeading} className="text-xl font-semibold outline-none">
					Application sent
				</h1>
				<p className="text-muted-foreground">
					We review {flow.name.trim() || 'your application'} within two working days and tell you
					here and by email. Until then your inbox is ready to use.
				</p>
			</div>
			<Button className="justify-self-start">Go to my inbox</Button>
		</div>
	);
}

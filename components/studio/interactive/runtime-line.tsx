// One line under the canvas saying what the preview shows (issue 77, design 29): the runtime
// running, refusing, or not reached, and why; or the static version.
import { OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { InteractivePreviewState } from './use-interactive-preview';

export function RuntimeLine({
	version,
	state,
	reducedMotion,
	className
}: {
	version: 'interactive' | 'static';
	state: InteractivePreviewState;
	reducedMotion: boolean;
	className?: string;
}) {
	const base = cn('flex items-center justify-center gap-1.5 text-center text-xs', className);
	if (version === 'static')
		return (
			<p className={cn(base, 'text-muted-foreground')}>
				Static version: what readers see without script.
			</p>
		);

	const warn = (text: string) => (
		<p className={base}>
			<TriangleAlertIcon aria-hidden className="size-3.5 shrink-0 text-amber-600" />
			{text}
		</p>
	);
	const refused = (text: string) => (
		<p className={base}>
			<OctagonXIcon aria-hidden className="size-3.5 shrink-0 text-destructive" />
			Refused: {text}
		</p>
	);

	switch (state.kind) {
		case 'refused':
			return refused(`${state.problem.replace(/\.$/, '')}, so nothing mounts.`);
		case 'withdrawn':
			return warn(`${state.component} was withdrawn, so readers get the static version.`);
		case 'unavailable':
			return state.reason === 'preparing' ? (
				<p className={cn(base, 'text-muted-foreground')}>Preparing the preview…</p>
			) : state.reason === 'clock' ? (
				warn('Components can’t run here: this device’s clock is off. Slots are left empty.')
			) : (
				warn('Components can’t run here: the frames server isn’t set up. Slots are left empty.')
			);
		case 'frame': {
			const { status } = state;
			if (status === 'starting')
				return <p className={cn(base, 'text-muted-foreground')}>Starting the components…</p>;
			if (status === 'silent')
				return warn('The preview didn’t start, so its slots are left empty.');
			if (status.state === 'refused')
				return refused('the runtime didn’t accept this document, so nothing mounts.');
			const { mounted, failed } = status;
			return (
				<p className={cn(base, 'text-muted-foreground')}>
					<span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
					{mounted} {mounted === 1 ? 'component' : 'components'} running
					{failed > 0 ? `, ${failed} failed to mount` : ''}
					{reducedMotion ? ', reduced motion' : ''}
				</p>
			);
		}
	}
}

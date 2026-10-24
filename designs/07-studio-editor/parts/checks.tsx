// Prepublish checks: blocking problems first, then warnings, then what passed.
import { CircleCheckIcon, OctagonXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Check, Editor } from './editor-state';

export const levelInfo: Record<
	Check['level'],
	{ label: string; icon: LucideIcon; className: string }
> = {
	blocking: { label: 'Must fix', icon: OctagonXIcon, className: 'text-destructive' },
	warning: {
		label: 'Worth fixing',
		icon: TriangleAlertIcon,
		className: 'text-amber-700 dark:text-amber-400'
	},
	pass: {
		label: 'Passed',
		icon: CircleCheckIcon,
		className: 'text-emerald-700 dark:text-emerald-400'
	}
};

export const levelOrder: Check['level'][] = ['blocking', 'warning', 'pass'];

export function Checks({ editor, columns = false }: { editor: Editor; columns?: boolean }) {
	return (
		<div className={columns ? 'grid gap-x-6 gap-y-4 md:grid-cols-3' : 'space-y-4'}>
			{levelOrder.map((level) => {
				const info = levelInfo[level];
				const items = editor.checks.filter((c) => c.level === level);
				return (
					<section key={level}>
						<h3 className={cn('flex items-center gap-1.5 text-sm font-medium', info.className)}>
							<info.icon className="size-4" />
							{info.label}
							<span className="text-muted-foreground">{items.length}</span>
						</h3>
						<ul className="mt-1.5 space-y-2">
							{items.length === 0 ? <li className="text-sm text-muted-foreground">None.</li> : null}
							{items.map((check) => (
								<li key={check.id} className="text-sm">
									<p className="font-medium">{check.title}</p>
									<p className="text-muted-foreground">{check.detail}</p>
									{check.where ? (
										<Button variant="link" size="sm" className="h-auto p-0 text-xs">
											Go to {check.where}
										</Button>
									) : null}
								</li>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

/** The three counts, as an icon and a number each. */
export function ChecksSummary({ editor }: { editor: Editor }) {
	return (
		<span className="inline-flex items-center gap-2 text-xs tabular-nums">
			{levelOrder.map((level) => {
				const info = levelInfo[level];
				return (
					<span key={level} className={cn('inline-flex items-center gap-0.5', info.className)}>
						<info.icon className="size-3.5" />
						{editor.count[level]}
						<span className="sr-only">{info.label}</span>
					</span>
				);
			})}
		</span>
	);
}

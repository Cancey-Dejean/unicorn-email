// What already went out, newest first: totals only.
import { formatCount } from '@/designs/mock/studio';
import { shortDay } from './schedule';

export type Past = { day: string; title?: string; delivered: number | null; opened?: number };

export function PastSends({ title, sends }: { title: string; sends: Past[] }) {
	return (
		<section aria-labelledby="past" className="grid gap-2">
			<h3 id="past" className="text-sm font-medium">
				{title}
			</h3>
			<ul className="divide-y rounded-lg border text-sm">
				{sends.map((send) => (
					<li
						key={send.day}
						className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2.5"
					>
						<span className="w-24 shrink-0 tabular-nums">{shortDay(send.day)}</span>
						{send.title ? <span className="min-w-0 flex-1 basis-40">{send.title}</span> : null}
						<span className="ms-auto text-muted-foreground tabular-nums">
							{send.delivered === null
								? 'Skipped'
								: `${formatCount(send.delivered)} delivered · ${send.opened}% opened`}
						</span>
					</li>
				))}
			</ul>
		</section>
	);
}

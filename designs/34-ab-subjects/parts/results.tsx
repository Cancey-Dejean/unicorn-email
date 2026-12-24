/** Each subject with its share opened: a bar each, on the same scale. */
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Letter } from './letter';
import { letters, people, percent, rateOf, type Result } from './subjects';

export function Results({
	results,
	best,
	badge
}: {
	results: Result[];
	/** The one to mark, or null while nothing is decided. */
	best: number | null;
	/** What the marked one is: "Sent to the rest". */
	badge?: string;
}) {
	return (
		<ol className="divide-y rounded-lg border">
			{results.map((result, index) => (
				<li key={letters[index]} className="grid gap-3 p-4">
					<div className="flex items-start gap-3">
						<Letter index={index} strong={index === best} />
						<div className="min-w-0 flex-1 text-sm">
							<p className="font-medium text-pretty">{result.subject}</p>
							<p className="text-muted-foreground tabular-nums">
								{people(result.opened)} of {people(result.delivered)} opened it
							</p>
							{index === best && badge ? (
								<Badge variant="secondary" className="mt-1.5">
									{badge}
								</Badge>
							) : null}
						</div>
						<p className="text-2xl font-semibold tabular-nums">{percent(rateOf(result))}</p>
					</div>
					<div className="h-2 rounded-full bg-muted" aria-hidden>
						<div
							className={cn(
								'h-full rounded-full',
								index === best ? 'bg-primary' : 'bg-muted-foreground/50'
							)}
							style={{ width: percent(rateOf(result)) }}
						/>
					</div>
				</li>
			))}
		</ol>
	);
}

// A promotion's funnel: each step as a bar, out of the copies delivered. Hidden for small sends.
import { count, rate, shown, steps, type PromotionStats } from './stats';

export function Funnel({ stats }: { stats: PromotionStats }) {
	if (!shown(stats.delivered)) return <SmallSend />;
	return (
		<ol className="grid gap-3">
			{steps(stats).map((step) => (
				<li key={step.label} className="grid gap-1 text-sm">
					<div className="flex justify-between gap-3">
						<span>{step.label}</span>
						<span className="tabular-nums">
							{count(step.value)}
							{step.label === 'Delivered' ? null : (
								<span className="ms-2 text-muted-foreground">{rate(step.value, step.of)}</span>
							)}
						</span>
					</div>
					<div className="h-2 rounded-full bg-muted">
						<div
							className="h-2 rounded-full bg-primary"
							style={{ width: shown(step.value) ? `${(step.value / step.of) * 100}%` : '0%' }}
						/>
					</div>
				</li>
			))}
		</ol>
	);
}

export function SmallSend() {
	return (
		<p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
			Sent to fewer than 10 people, so its numbers aren’t shown: with so few, they could point to
			someone.
		</p>
	);
}

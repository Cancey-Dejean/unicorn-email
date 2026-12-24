// The Plan page around each option: the studio, who may change things, and how it is paid.
import { ExternalLinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { owner } from './usage';

export function PlanPage({
	member = false,
	children
}: {
	/** Seen by someone on the team who isn't the owner. */
	member?: boolean;
	children: React.ReactNode;
}) {
	return (
		<StudioShell title="Plan">
			<div className="mx-auto grid w-full max-w-5xl gap-8 p-4 pb-40 lg:p-6 lg:pb-40">
				<p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
					Placeholder prices and limits. The real ones aren’t set yet.
				</p>
				{member ? (
					<p className="rounded-lg border bg-muted/40 p-3 text-sm">
						Only the owner can change the plan or see payments. Yours is {owner}.
					</p>
				) : null}
				{children}
			</div>
		</StudioShell>
	);
}

/** Cards and invoices live with the payment service, never in Unicorn Email. */
export function Payment({ children }: { children: React.ReactNode }) {
	return (
		<section
			aria-labelledby="payment"
			className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm"
		>
			<div className="grid gap-0.5">
				<h2 id="payment" className="font-medium">
					Payment
				</h2>
				<p className="text-muted-foreground">{children}</p>
			</div>
			<Button size="sm" variant="outline">
				Card and invoices <ExternalLinkIcon />
			</Button>
		</section>
	);
}

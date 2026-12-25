// The Promotions page (06) with The Autumn Table published first. Each option decides what that
// row says and does; the others are as they are today.
import { StatusBadge } from '@/components/studio/lists/status-badge';
import { Button } from '@/components/ui/button';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { formatCount, studioPromotions } from '@/designs/mock/studio';
import { audience, corrected, sentOn } from './story';

const others = studioPromotions.filter(({ id }) => ['p5', 'p7', 'p8'].includes(id));

export function PromotionsPage({
	when = `Published ${sentOn}`,
	note,
	actions,
	children
}: {
	when?: string;
	/** Under the title: that the promotion was changed since. */
	note?: React.ReactNode;
	actions: React.ReactNode;
	/** What an action opens. */
	children?: React.ReactNode;
}) {
	return (
		<StudioShell title="Promotions">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
						<TableHead>Status</TableHead>
						<TableHead className="max-lg:hidden">When</TableHead>
						<TableHead className="text-end max-md:hidden">Delivered</TableHead>
						<TableHead className="pe-4 text-end lg:pe-6">Actions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<TableRow>
						<TableCell className="ps-4 whitespace-normal lg:ps-6">
							<span className="block font-medium">{corrected.title}</span>
							{note ? <span className="mt-1 block text-xs">{note}</span> : null}
						</TableCell>
						<TableCell>
							<StatusBadge status="published" />
						</TableCell>
						<TableCell className="text-muted-foreground max-lg:hidden">{when}</TableCell>
						<TableCell className="text-end tabular-nums max-md:hidden">{audience}</TableCell>
						<TableCell className="pe-4 lg:pe-6">
							<div className="flex justify-end gap-1">{actions}</div>
						</TableCell>
					</TableRow>
					{others.map(({ id, title, status, when: at, delivered }) => (
						<TableRow key={id}>
							<TableCell className="ps-4 font-medium whitespace-normal lg:ps-6">{title}</TableCell>
							<TableCell>
								<StatusBadge status={status} />
							</TableCell>
							<TableCell className="text-muted-foreground max-lg:hidden">{at}</TableCell>
							<TableCell className="text-end tabular-nums max-md:hidden">
								{formatCount(delivered)}
							</TableCell>
							<TableCell className="pe-4 lg:pe-6">
								<div className="flex justify-end">
									<Button size="sm" variant="outline" aria-label={`Edit ${title}`}>
										Edit
									</Button>
								</div>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			{children}
		</StudioShell>
	);
}

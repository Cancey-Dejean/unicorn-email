// What the queue says when there's nothing left to look at.
import { CircleCheckIcon } from 'lucide-react';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';

export function EmptyQueue({ what = 'the queue' }: { what?: string }) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleCheckIcon />
				</EmptyMedia>
				<EmptyTitle>Nothing in {what}</EmptyTitle>
				<EmptyDescription>
					Sends from publishers who aren’t verified, reported promotions and promotions the checks
					flagged show up here.
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

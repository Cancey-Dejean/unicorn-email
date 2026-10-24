'use client';

// A publisher or a promotion in a side sheet, with its one action. A promotion is shown through
// PromotionFrame, exactly as subscribers see it, so a takedown is decided on the real thing.
import { PromotionFrame } from '@/components/promotion-frame';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { formatCount } from '@/designs/mock/studio';
import { AdminBadge } from './admin-badge';
import type { AdminState } from './admin-state';
import { PublisherDetail } from './publisher-detail';
import { SubjectAction } from './subject-action';

export function SubjectSheet({ admin }: { admin: AdminState }) {
	const subject = admin.viewing;
	return (
		<Sheet open={subject !== null} onOpenChange={(open) => !open && admin.view(null)}>
			<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
				{subject?.kind === 'publisher' ? (
					<>
						<SheetHeader className="sr-only">
							<SheetTitle>{subject.publisher.publisher.name}</SheetTitle>
							<SheetDescription>Publisher details</SheetDescription>
						</SheetHeader>
						<div className="overflow-y-auto p-6 pt-12">
							<PublisherDetail admin={admin} publisher={subject.publisher} />
						</div>
					</>
				) : subject ? (
					<>
						<SheetHeader className="pe-12">
							<SheetTitle className="truncate">{subject.promotion.promotion.title}</SheetTitle>
							<SheetDescription>
								{subject.promotion.promotion.publisher.name} · {subject.promotion.published} ·{' '}
								{formatCount(subject.promotion.delivered)} delivered
							</SheetDescription>
							<div className="flex flex-wrap items-center gap-2 pt-2 text-sm">
								<AdminBadge status={subject.promotion.status} />
								<span className="text-muted-foreground">
									{subject.promotion.reason ??
										(subject.promotion.reports
											? `${subject.promotion.reports} reports`
											: 'No reports')}
								</span>
								<span className="ms-auto">
									<SubjectAction admin={admin} subject={subject} />
								</span>
							</div>
						</SheetHeader>
						<div className="min-h-0 flex-1 border-t">
							<PromotionFrame
								promotion={subject.promotion.promotion}
								title={`Promotion from ${subject.promotion.promotion.publisher.name}: ${subject.promotion.promotion.title}`}
							/>
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	);
}

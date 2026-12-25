// The reading pane (02) with the updated promotion in it, and room for each option's note.
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { PromotionFrame } from '@/components/promotion-frame';
import { VerifiedMark } from '@/components/verified-mark';
import { corrected, sentOn } from './story';

export function Reader({
	when = sentOn,
	note
}: {
	/** Beside the brand, where the date it arrived is. */
	when?: React.ReactNode;
	/** Between the header and the promotion. */
	note?: React.ReactNode;
}) {
	return (
		<div className="flex h-svh justify-end bg-muted">
			<section
				aria-label="Reading pane"
				className="flex h-full w-full max-w-2xl flex-col border-s bg-background"
			>
				<header className="border-b px-5 py-4">
					<h1 className="text-lg font-semibold">{corrected.title}</h1>
					<div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
						<PublisherAvatar name={corrected.publisher.name} className="size-6" showName />
						<VerifiedMark label />
						<span className="ms-auto text-xs text-muted-foreground">{when}</span>
					</div>
				</header>
				{note}
				<div className="min-h-0 flex-1 bg-muted p-4">
					<div className="h-full overflow-hidden rounded-lg border shadow-xs">
						<PromotionFrame
							promotion={corrected}
							title={`Promotion from ${corrected.publisher.name}: ${corrected.title}`}
						/>
					</div>
				</div>
			</section>
		</div>
	);
}

'use client';

// A published promotion as readers see it (ADR-004, issue 76): its interactive version from the
// third origin when there's a link to it, and otherwise the static version in `PromotionFrame`,
// which every interactive promotion is published with. There is no link when the
// `interactivePromotions` flag is off, a component it uses was withdrawn, or it has no interactive
// version, so each of those shows the static version with nothing else to do.
//
// The interactive frame is as tall as its content, so it scrolls in this container; the static
// frame fills the container and scrolls itself. A frame that navigates itself away falls back to
// the static version too.
import { useState } from 'react';
import { InteractivePromotionFrame } from '@/components/interactive-promotion-frame';
import { PromotionFrame } from '@/components/promotion-frame';
import type { PromotionSource } from '@/lib/promotion-document';

type PromotionViewProps = {
	promotion: PromotionSource;
	title: string;
	/** Where the static version loads from (`frameSource`). */
	frame: { pending?: boolean; src: string | null };
	/** The interactive link query's result: undefined while loading, null when there's none. */
	interactive: { url: string } | null | undefined;
	/** Called once per event name the interactive version reports. */
	onEngagement?: (event: string) => void;
};

export function PromotionView({
	promotion,
	title,
	frame,
	interactive,
	onEngagement
}: PromotionViewProps) {
	const [left, setLeft] = useState(false);
	if (interactive && !left) {
		return (
			<div data-slot="promotion-view" className="size-full overflow-y-auto bg-white">
				<InteractivePromotionFrame
					src={interactive.url}
					title={title}
					onEngagement={onEngagement}
					onLeft={() => setLeft(true)}
				/>
			</div>
		);
	}
	return (
		<PromotionFrame
			promotion={promotion}
			title={title}
			src={frame.src}
			pending={frame.pending || interactive === undefined}
		/>
	);
}

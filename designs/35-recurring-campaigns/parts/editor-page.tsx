// The studio editor (07) around a promotion, with room for what each option puts in the header.
import { ChevronLeftIcon } from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import type { Promotion } from '@/designs/mock/data';

export function EditorPage({
	promotion,
	title = promotion.title,
	back,
	onBack,
	actions,
	children
}: {
	promotion: Promotion;
	title?: string;
	back: string;
	onBack?: () => void;
	actions: React.ReactNode;
	/** Above the preview. */
	children?: React.ReactNode;
}) {
	return (
		<div className="flex h-svh flex-col bg-muted/60">
			<header className="flex h-14 shrink-0 items-center gap-2 px-3">
				<Button variant="ghost" size="icon-sm" aria-label={back} onClick={onBack}>
					<ChevronLeftIcon className="rtl:rotate-180" />
				</Button>
				<h1 className="min-w-0 truncate text-sm font-medium">{title}</h1>
				<div className="ms-auto flex shrink-0 gap-2">{actions}</div>
			</header>
			<main className="flex min-h-0 flex-1 flex-col gap-2 p-2 pt-0">
				{children}
				<div className="mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-hidden rounded-2xl border bg-background shadow-sm">
					<PromotionFrame promotion={promotion} title={`Preview of ${promotion.title}`} />
				</div>
			</main>
		</div>
	);
}

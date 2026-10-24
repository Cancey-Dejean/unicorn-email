'use client';

// 08 Studio publish · Option 2: One short page
//
// Mobbin references (researched through the Mobbin MCP):
// - Mailchimp — https://mobbin.com/screens/21b6b0ef-7496-4013-ab72-6d7bfea352b5
//   Taken: a single column of plainly-titled sections (who, when) with the content preview
//   beside it, and one send button.
// - Customer.io — https://mobbin.com/screens/1bf2ba3d-44c9-4580-b59e-ced6656114ba
//   Taken: the review reads top to bottom like a summary, one fact per section.
// - Podia — https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2
//   Taken: after sending, the page becomes one status card with the count sent.
import { ChevronLeftIcon } from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { CampaignStatus } from './parts/campaign-status';
import {
	actionLabel,
	AudienceLine,
	ConfirmText,
	confirmTitle,
	StagePicker,
	TestSend,
	WhenChoice
} from './parts/flow-parts';
import { usePublishFlow } from './parts/publish-flow';

export default function OneShortPage() {
	const flow = usePublishFlow();

	return (
		<>
			<div className="flex min-h-svh flex-col bg-background">
				<header className="flex h-14 shrink-0 items-center gap-2 px-3">
					<Button variant="ghost" size="sm">
						<ChevronLeftIcon /> Back to editing
					</Button>
					<span className="ms-auto max-md:hidden">
						<StagePicker flow={flow} />
					</span>
				</header>

				<main className="mx-auto grid w-full max-w-4xl flex-1 gap-10 px-4 py-8 md:grid-cols-[1fr_18rem]">
					<div className="max-w-md">
						{flow.status ? (
							<>
								<p className="text-sm text-muted-foreground">{flow.title}</p>
								<div className="mt-2">
									<CampaignStatus flow={flow} />
								</div>
							</>
						) : (
							<>
								<h1 className="text-2xl font-semibold tracking-tight">Publish</h1>
								<p className="mt-1 text-muted-foreground">{flow.title}</p>

								<section className="mt-8">
									<h2 className="mb-3 font-medium">Who gets it</h2>
									<AudienceLine flow={flow} />
								</section>
								<section className="mt-8">
									<h2 className="mb-3 font-medium">When</h2>
									<WhenChoice flow={flow} />
								</section>
								<div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
									<Button onClick={flow.review}>{actionLabel(flow)}</Button>
									<TestSend flow={flow} />
								</div>
							</>
						)}
					</div>

					{/* What is being published, kept small and to the side. */}
					<aside className="max-md:hidden">
						<div className="aspect-3/4 overflow-hidden rounded-xl border shadow-xs">
							<div className="pointer-events-none size-[250%] origin-top-left scale-40">
								<PromotionFrame
									promotion={flow.promotion}
									title={`Preview of ${flow.title}`}
									tabIndex={-1}
									aria-hidden="true"
								/>
							</div>
						</div>
					</aside>
				</main>
			</div>

			<Dialog
				open={flow.stage === 'confirm'}
				onOpenChange={(open) => !open && flow.stage === 'confirm' && flow.back()}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>{confirmTitle(flow)}</DialogTitle>
						<DialogDescription className="sr-only">Confirm before publishing.</DialogDescription>
					</DialogHeader>
					<ConfirmText flow={flow} />
					<DialogFooter>
						<Button variant="outline" onClick={flow.back}>
							Back
						</Button>
						<Button onClick={flow.publish}>{actionLabel(flow)}</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

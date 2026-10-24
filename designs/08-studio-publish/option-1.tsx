'use client';

// 08 Studio publish · Option 1: One dialog
//
// Mobbin references (researched through the Mobbin MCP):
// - Klaviyo — https://mobbin.com/screens/48b842e4-bad4-4daf-ab38-9262a5cdaa61
//   Taken: "Schedule or send" as one dialog over the editor, with the two choices as cards at
//   the top and the button's wording following the choice.
// - Eventbrite — https://mobbin.com/screens/c659ef6e-f76b-4dfc-8f07-34b10072b6e8
//   Taken: a final confirmation that says in one sentence how many people are about to get it.
// - Posh — https://mobbin.com/screens/d759b037-9cd4-4846-ac37-8c3e5b739297
//   Taken: after sending starts, the same surface shows progress and says you may leave.
import { useState } from 'react';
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
import { EditorBackdrop } from './parts/editor-backdrop';
import {
	actionLabel,
	AudienceLine,
	ConfirmText,
	confirmTitle,
	TestSend,
	WhenChoice
} from './parts/flow-parts';
import { usePublishFlow } from './parts/publish-flow';

export default function OneDialog() {
	const flow = usePublishFlow();
	const [open, setOpen] = useState(true);

	return (
		<>
			<EditorBackdrop
				flow={flow}
				publish={
					<Button size="sm" onClick={() => setOpen(true)}>
						{flow.status ? 'Status' : 'Publish'}
					</Button>
				}
			/>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="sm:max-w-md">
					{flow.stage === 'setup' ? (
						<>
							<DialogHeader>
								<DialogTitle>Publish this promotion</DialogTitle>
								<DialogDescription>Choose when it goes out.</DialogDescription>
							</DialogHeader>
							<WhenChoice flow={flow} />
							<AudienceLine flow={flow} />
							<TestSend flow={flow} />
							<DialogFooter>
								<Button variant="outline" onClick={() => setOpen(false)}>
									Cancel
								</Button>
								<Button onClick={flow.review}>Continue</Button>
							</DialogFooter>
						</>
					) : flow.stage === 'confirm' ? (
						<>
							<DialogHeader>
								<DialogTitle>{confirmTitle(flow)}</DialogTitle>
								<DialogDescription className="sr-only">
									Confirm before publishing.
								</DialogDescription>
							</DialogHeader>
							<ConfirmText flow={flow} />
							<DialogFooter>
								<Button variant="outline" onClick={flow.back}>
									Back
								</Button>
								<Button onClick={flow.publish}>{actionLabel(flow)}</Button>
							</DialogFooter>
						</>
					) : (
						<>
							<DialogHeader className="sr-only">
								<DialogTitle>Publishing status</DialogTitle>
								<DialogDescription>What happened after publishing.</DialogDescription>
							</DialogHeader>
							<CampaignStatus flow={flow} compact />
						</>
					)}
				</DialogContent>
			</Dialog>
		</>
	);
}

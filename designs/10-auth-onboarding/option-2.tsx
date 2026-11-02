'use client';

// 10 Auth and onboarding · Option 2: Split, with a promotion beside it
//
// Starts from the shadcn login-02 block: the form in one half, a picture in the other.
// Here the picture is a real promotion, so the product explains itself. The second half is
// hidden below lg. These screens sit outside the dashboard shell.
//
// Mobbin references (researched through the Mobbin MCP):
// - Clay — https://mobbin.com/screens/c8a7c270-676e-4cbd-9fb8-3e96a01022f5
//   Taken: name top left, the form in the left half, the product itself shown in the right half.
// - fal — https://mobbin.com/screens/6b2cc39b-b142-4589-b277-1583b445f8f1
//   Taken: after sign-up the same split stays, with the "how will you use it" cards on the left.
// - Wix — https://mobbin.com/screens/36826f7f-bb98-4373-a099-255e01825973
//   Taken: beside the application form, a short numbered "how it works".
import { Brand } from '@/components/brand';
import { PromotionFrame } from '@/components/promotion-frame';
import { promotions } from '@/designs/mock/data';
import { ApplicationForm } from './parts/application-form';
import { ApplicationSent } from './parts/application-sent';
import { reviewSteps, stepHeading, useAuthFlow, useStepFocus } from './parts/auth-flow';
import { ClerkStandIn } from './parts/clerk-stand-in';
import { PersonaChoice } from './parts/persona-choice';
import { PersonaContinue } from './parts/persona-continue';
import { StagePicker } from './parts/stage-picker';

const promotion = promotions.autumnTable;

export default function SplitWithPromotion() {
	const flow = useAuthFlow();
	const stepRef = useStepFocus(flow.stage);
	const applying = flow.stage === 'apply' || flow.stage === 'submitted';

	return (
		<>
			<div ref={stepRef} className="grid min-h-svh lg:grid-cols-2">
				<div className="flex flex-col gap-8 p-4 sm:p-8">
					<Brand />
					<main className="flex flex-1 items-center justify-center">
						<div className="grid w-full max-w-md justify-items-center gap-6">
							{flow.stage === 'sign-in' || flow.stage === 'sign-up' ? (
								<ClerkStandIn flow={flow} />
							) : flow.stage === 'persona' ? (
								<>
									<h1
										{...stepHeading}
										className="justify-self-start text-2xl font-semibold outline-none"
									>
										How will you use Unicorn Email?
									</h1>
									<div className="grid w-full gap-6">
										<PersonaChoice flow={flow} layout="cards" />
										<PersonaContinue flow={flow} />
									</div>
								</>
							) : flow.stage === 'apply' ? (
								<>
									<h1
										{...stepHeading}
										className="justify-self-start text-2xl font-semibold outline-none"
									>
										Apply to publish
									</h1>
									<div className="w-full">
										<ApplicationForm flow={flow} />
									</div>
								</>
							) : (
								<div className="w-full">
									<ApplicationSent flow={flow} />
								</div>
							)}
						</div>
					</main>
				</div>

				<aside className="hidden bg-muted p-8 lg:flex lg:items-center lg:justify-center">
					{applying ? (
						<div className="grid max-w-sm gap-4">
							<h2 className="font-medium">How it works</h2>
							<ol className="grid gap-4 text-sm">
								{reviewSteps.map((step, index) => (
									<li key={step} className="flex gap-3">
										<span className="text-muted-foreground tabular-nums">{index + 1}.</span>
										{step}
									</li>
								))}
							</ol>
						</div>
					) : (
						<div className="h-[min(44rem,80svh)] w-full max-w-md overflow-hidden rounded-2xl border shadow-sm">
							<PromotionFrame
								promotion={promotion}
								title={`Sample promotion from ${promotion.publisher.name}: ${promotion.title}`}
							/>
						</div>
					)}
				</aside>
			</div>

			<StagePicker flow={flow} />
		</>
	);
}

'use client';

// 10 Auth and onboarding · Option 3: One card on a quiet canvas
//
// Starts from the shadcn login-03 block: a muted page, the name above, one card in the
// middle. Onboarding stays in that same card, with a two-step marker. These screens sit outside
// the dashboard shell.
//
// Mobbin references (researched through the Mobbin MCP):
// - Visual Electric — https://mobbin.com/screens/0dec82db-ab7f-4b50-b93e-ad24079f09ff
//   Taken: a tinted page with the name above a single white card.
// - Descript — https://mobbin.com/screens/e36ff833-6f54-4fe6-8bb7-079993327eae
//   Taken: the "what are you using it for" choices as cards side by side, icon above the title.
// - Grammarly — https://mobbin.com/screens/965e4e5e-731a-4408-9e18-9ff0df5ae986
//   Taken: "Step 1 of 2" with a small bar, so the publisher path is known to be short.
import { Brand } from '@/components/brand';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ApplicationForm } from './parts/application-form';
import { ApplicationSent } from './parts/application-sent';
import { stepHeading, useAuthFlow, useStepFocus } from './parts/auth-flow';
import { ClerkStandIn } from './parts/clerk-stand-in';
import { PersonaChoice } from './parts/persona-choice';
import { PersonaContinue } from './parts/persona-continue';
import { StagePicker } from './parts/stage-picker';

export default function OneCardOnQuietCanvas() {
	const flow = useAuthFlow();
	const stepRef = useStepFocus(flow.stage);
	const auth = flow.stage === 'sign-in' || flow.stage === 'sign-up';

	return (
		<>
			<div
				ref={stepRef}
				className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 py-10"
			>
				<Brand />
				{auth ? (
					// Clerk brings its own card, so it sits straight on the canvas.
					<ClerkStandIn flow={flow} className="shadow-sm" />
				) : (
					<Card className="w-full max-w-lg">
						<CardHeader>
							{flow.stage !== 'submitted' ? (
								<>
									<div className="flex items-center gap-2 pb-2 text-xs text-muted-foreground">
										<span aria-hidden="true" className="h-1 w-8 rounded-full bg-primary" />
										<span
											aria-hidden="true"
											className={cn(
												'h-1 w-8 rounded-full',
												flow.step === 2 ? 'bg-primary' : 'bg-border'
											)}
										/>
										Step {flow.step} of 2
									</div>
									{/* CardTitle is a <div>; the step title is the page's heading, so it is an <h1>
									    with CardTitle's look. Focus lands here on each step change (#100). */}
									<h1
										{...stepHeading}
										data-slot="card-title"
										className="font-heading text-xl leading-normal font-medium outline-none"
									>
										{flow.stage === 'persona'
											? 'How will you use Unicorn Email?'
											: 'Apply to publish'}
									</h1>
									<CardDescription>
										{flow.stage === 'persona'
											? 'Pick one to start with.'
											: 'We review every publisher before they can send.'}
									</CardDescription>
								</>
							) : null}
						</CardHeader>
						<CardContent className="grid gap-6">
							{flow.stage === 'persona' ? (
								<>
									<PersonaChoice flow={flow} layout="cards" />
									<PersonaContinue flow={flow} />
								</>
							) : flow.stage === 'apply' ? (
								<ApplicationForm flow={flow} />
							) : (
								<ApplicationSent flow={flow} />
							)}
						</CardContent>
					</Card>
				)}
			</div>

			<StagePicker flow={flow} />
		</>
	);
}

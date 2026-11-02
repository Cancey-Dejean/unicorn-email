'use client';

// 10 Auth and onboarding · Option 1: Centred and bare
//
// Starts from the shadcn login-01 block: one narrow centred column on a plain page. These
// screens sit outside the dashboard shell; nobody is signed in yet.
//
// Mobbin references (researched through the Mobbin MCP):
// - ElevenLabs — https://mobbin.com/screens/454f212d-aaac-4307-b45e-df8ca4eb6248
//   Taken: the name at the top of an empty page and the form alone in the middle.
// - Perplexity — https://mobbin.com/screens/be77de08-7011-42a4-914f-00a1368ec9c5
//   Taken: the "how do you want to use it" question as stacked rows, icon then title and a line.
// - Cake Equity — https://mobbin.com/screens/e204e355-3374-4e66-92dc-cb3fc99af132
//   Taken: a short single-column form under a plain centred heading.
import { Brand } from '@/components/brand';
import { ApplicationForm } from './parts/application-form';
import { ApplicationSent } from './parts/application-sent';
import { stepHeading, useAuthFlow, useStepFocus } from './parts/auth-flow';
import { ClerkStandIn } from './parts/clerk-stand-in';
import { PersonaChoice } from './parts/persona-choice';
import { PersonaContinue } from './parts/persona-continue';
import { StagePicker } from './parts/stage-picker';

export default function CentredAndBare() {
	const flow = useAuthFlow();
	const stepRef = useStepFocus(flow.stage);

	return (
		<>
			<div
				ref={stepRef}
				className="flex min-h-svh flex-col items-center gap-10 p-4 pt-8 sm:gap-16 sm:pt-12"
			>
				<Brand />
				<main className="grid w-full max-w-md justify-items-center gap-6">
					{flow.stage === 'sign-in' || flow.stage === 'sign-up' ? (
						<ClerkStandIn flow={flow} />
					) : flow.stage === 'persona' ? (
						<>
							<h1 {...stepHeading} className="text-center text-2xl font-semibold outline-none">
								How will you use Unicorn Email?
							</h1>
							<div className="grid w-full gap-6">
								<PersonaChoice flow={flow} />
								<PersonaContinue flow={flow} />
							</div>
						</>
					) : flow.stage === 'apply' ? (
						<>
							<div className="grid gap-1 text-center">
								<h1 {...stepHeading} className="text-2xl font-semibold outline-none">
									Apply to publish
								</h1>
								<p className="text-muted-foreground">
									We review every publisher before they can send.
								</p>
							</div>
							<div className="w-full">
								<ApplicationForm flow={flow} />
							</div>
						</>
					) : (
						<div className="w-full">
							<ApplicationSent flow={flow} />
						</div>
					)}
				</main>
			</div>

			<StagePicker flow={flow} />
		</>
	);
}

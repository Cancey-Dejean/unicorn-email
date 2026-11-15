'use client';

// 16 Publisher verification · Option 2: Three steps
//
// Verifying is laid out as three numbered steps that each say whether they're done: your
// website, the record to add, and Unicorn Email's review. Only the step you're on is open.
// Readers see the mark and the word Verified beside the name.
//
// Mobbin references (researched through the Mobbin MCP):
// - Outseta — https://mobbin.com/screens/18bd2af6-3823-4b98-aa54-80ba10af9e15
//   Taken: numbered steps, each with its status on the right, and Verify at the end of the last.
// - folk — https://mobbin.com/screens/53d5ca64-47e3-4745-b549-cd0be5477aca
//   Taken: a step that turns to Verified with a line on what you can do now.
// - Tripadvisor — https://mobbin.com/screens/fa704337-299a-444d-add7-d158fd9a4b61
//   Taken: two ways to prove it, chosen side by side, with what each needs.
import { CheckIcon, RefreshCwIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { cn } from '@/lib/utils';
import { AdminReview } from './parts/admin-review';
import { DesignControls } from './parts/design-controls';
import { DnsRecord } from './parts/dns-record';
import { ReaderPreview } from './parts/reader-preview';
import { StepBadge } from './parts/step-badge';
import { StepControl } from './parts/step-control';
import { SubscriberShell } from './parts/subscriber-shell';
import { VerifiedMark } from './parts/verified-mark';
import { benefits, domain, publisher, useVerification, type Step } from './parts/verification';
import { ViewSwitch, type View } from './parts/view-switch';

/** Which numbered step is open, and which are done, at each point. */
const at = (step: Step) =>
	step === 'start' || step === 'declined'
		? 1
		: step === 'added' || step === 'checking' || step === 'missing'
			? 2
			: step === 'review'
				? 3
				: 4;

export default function ThreeSteps() {
	const verification = useVerification();
	const [view, setView] = useState<View>('publisher');
	const { step } = verification;
	const current = at(step);
	const switcher = <ViewSwitch view={view} onChange={setView} />;

	if (view === 'admin') {
		return (
			<AdminShell title="Moderation">
				<DesignControls>{switcher}</DesignControls>
				<AdminReview />
			</AdminShell>
		);
	}
	if (view === 'reader') {
		return (
			<SubscriberShell title="Inbox">
				<DesignControls>{switcher}</DesignControls>
				<ReaderPreview
					name={
						<>
							{publisher.name}
							<VerifiedMark />
							<span className="text-xs font-normal text-emerald-700 dark:text-emerald-400">
								Verified
							</span>
						</>
					}
				/>
			</SubscriberShell>
		);
	}

	const sections = [
		{
			n: 1,
			title: 'Your website',
			done: `${domain}, the website you applied with`,
			body: (
				<div className="grid gap-3 text-sm">
					{step === 'declined' ? (
						<p className="text-destructive">
							Not approved last time: Impersonation. Check the website is yours, then try again.
						</p>
					) : null}
					<p>
						We’ll check that {publisher.name} owns <span className="font-medium">{domain}</span>.
					</p>
					<ul className="list-disc space-y-1 ps-5 text-muted-foreground">
						{benefits.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
					<Button className="self-start" onClick={() => verification.setStep('added')}>
						Continue
					</Button>
				</div>
			)
		},
		{
			n: 2,
			title: 'Prove it’s yours',
			done: 'Record found',
			body: (
				<div className="grid gap-4">
					<DnsRecord />
					{step === 'missing' ? (
						<output className="block text-sm text-amber-700 dark:text-amber-400">
							We couldn’t find it yet. DNS changes can take up to an hour; try again soon.
						</output>
					) : null}
					<Button
						className="self-start"
						disabled={step === 'checking'}
						onClick={verification.check}
					>
						<RefreshCwIcon className={step === 'checking' ? 'motion-safe:animate-spin' : ''} />
						{step === 'checking' ? 'Checking…' : 'Check the record'}
					</Button>
				</div>
			)
		},
		{
			n: 3,
			title: 'Unicorn Email reviews it',
			done: 'Verified on Nov 14',
			body: (
				<p className="text-sm">
					We found the record. An admin usually decides within a day; you’ll see the result here.
				</p>
			)
		}
	];

	return (
		<StudioShell title="Get verified">
			<DesignControls>
				<StepControl verification={verification} />
				{switcher}
			</DesignControls>
			<div className="mx-auto grid max-w-2xl gap-4 p-4 md:p-6">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h1 className="flex items-center gap-1.5 text-xl font-semibold">
						{publisher.name}
						{step === 'verified' ? <VerifiedMark className="size-5" /> : null}
					</h1>
					<StepBadge step={step} />
				</div>
				<ol className="grid gap-3">
					{sections.map((section) => {
						const done = current > section.n;
						const open = current === section.n;
						return (
							<li
								key={section.n}
								aria-current={open ? 'step' : undefined}
								className={cn('rounded-lg border', open && 'ring-1 ring-ring/30')}
							>
								<div className="flex items-center gap-3 p-4">
									<span
										className={cn(
											'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-medium',
											done && 'border-transparent bg-primary text-primary-foreground'
										)}
									>
										{done ? <CheckIcon className="size-4" aria-label="Done" /> : section.n}
									</span>
									<h2 className="flex-1 font-medium">{section.title}</h2>
									{done ? (
										<span className="text-sm text-muted-foreground">{section.done}</span>
									) : null}
								</div>
								{open ? <div className="border-t p-4">{section.body}</div> : null}
							</li>
						);
					})}
				</ol>
			</div>
		</StudioShell>
	);
}

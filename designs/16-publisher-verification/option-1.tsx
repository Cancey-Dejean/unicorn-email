'use client';

// 16 Publisher verification · Option 1: One settings page
//
// Verification is a page of the studio's settings, like a domain page: the website, where the
// request stands, the record to add with Copy beside each value, and Check now. Readers see a
// small mark beside the name, explained in a tooltip.
//
// Mobbin references (researched through the Mobbin MCP):
// - Grok — https://mobbin.com/screens/68e05949-06ff-43d9-aa74-51ede25936d4
//   Taken: one domain on its own page, a Pending badge beside it, and the TXT value with Copy.
// - Resend — https://mobbin.com/screens/ee71c976-8c06-4610-b736-afbb27829f87
//   Taken: a status under the domain's name and one button to check the records again.
// - Upwork — https://mobbin.com/screens/ebb17436-355e-49f0-91c9-cc4a6c4d96ee
//   Taken: "Your status" said plainly, with what verifying gets you above the button.
import { RefreshCwIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { AdminReview } from './parts/admin-review';
import { DesignControls } from './parts/design-controls';
import { DnsRecord } from './parts/dns-record';
import { ReaderPreview } from './parts/reader-preview';
import { StepBadge } from './parts/step-badge';
import { StepControl } from './parts/step-control';
import { VerifiedMark } from './parts/verified-mark';
import { benefits, domain, publisher, useVerification } from './parts/verification';
import { ViewSwitch, type View } from './parts/view-switch';
import { SubscriberShell } from './parts/subscriber-shell';

export default function OneSettingsPage() {
	const verification = useVerification();
	const [view, setView] = useState<View>('publisher');
	const { step } = verification;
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
							<Tooltip>
								<TooltipTrigger
									render={
										<button
											type="button"
											aria-label="Verified: what this means"
											className="inline-flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
										/>
									}
								>
									<VerifiedMark />
								</TooltipTrigger>
								<TooltipContent>
									Verified: {publisher.name} owns {domain}
								</TooltipContent>
							</Tooltip>
						</>
					}
				/>
			</SubscriberShell>
		);
	}

	return (
		<StudioShell title="Settings">
			<DesignControls>
				<StepControl verification={verification} />
				{switcher}
			</DesignControls>
			<div className="mx-auto grid max-w-2xl gap-6 p-4 md:p-6">
				<div>
					<h1 className="text-xl font-semibold">Verification</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Show that {publisher.name} owns its website.
					</p>
				</div>
				<Card>
					<CardHeader>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<CardTitle className="flex items-center gap-1.5">
								{domain}
								{step === 'verified' ? <VerifiedMark /> : null}
							</CardTitle>
							<StepBadge step={step} />
						</div>
						<CardDescription>
							{step === 'verified'
								? 'Verified on Nov 14. Readers see the mark beside your name.'
								: step === 'review'
									? 'We found the record. Unicorn Email’s admins usually decide within a day.'
									: step === 'declined'
										? 'Not approved: Impersonation. Check the website is yours, then ask again.'
										: 'The website you applied with. Verifying shows you own it.'}
						</CardDescription>
					</CardHeader>
					{step === 'verified' || step === 'review' ? null : (
						<CardContent className="grid gap-4">
							{step === 'start' || step === 'declined' ? (
								<>
									<ul className="list-disc space-y-1 ps-5 text-sm">
										{benefits.map((line) => (
											<li key={line}>{line}</li>
										))}
									</ul>
									<Button className="self-start" onClick={() => verification.setStep('added')}>
										{step === 'declined' ? 'Ask again' : 'Start verifying'}
									</Button>
								</>
							) : (
								<>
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
										<RefreshCwIcon
											className={step === 'checking' ? 'motion-safe:animate-spin' : ''}
										/>
										{step === 'checking' ? 'Checking…' : 'Check now'}
									</Button>
								</>
							)}
						</CardContent>
					)}
				</Card>
			</div>
		</StudioShell>
	);
}

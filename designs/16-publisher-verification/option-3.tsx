'use client';

// 16 Publisher verification · Option 3: Asked where you work
//
// No separate page: a card at the top of the studio's dashboard says what verifying gets you,
// and opens a dialog with the record and an "I've added it" box before Check. The card then
// keeps the status until it's done. Readers see the mark, and selecting it opens a short "About"
// card saying how the publisher was verified.
//
// Mobbin references (researched through the Mobbin MCP):
// - Base — https://mobbin.com/screens/4a6c1935-667c-452b-8a9e-bc704dbd72f3
//   Taken: "Get verified" introduced by what it gets you, before any steps.
// - Google Workspace — https://mobbin.com/screens/f238c4b7-1fe5-47a3-9b33-7ec625531ada
//   Taken: the code to paste, then a box to tick once it's added, before Confirm.
// - Instagram — https://mobbin.com/screens/7a5b6194-7755-4c77-9739-02fc22103273
//   Taken: the badge beside a name opening "About this account", which says what verified means.
import { BadgeCheckIcon, RefreshCwIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { AdminReview } from './parts/admin-review';
import { DesignControls } from './parts/design-controls';
import { DnsRecord } from './parts/dns-record';
import { ReaderPreview } from './parts/reader-preview';
import { StepBadge } from './parts/step-badge';
import { StepControl } from './parts/step-control';
import { SubscriberShell } from './parts/subscriber-shell';
import { VerifiedMark } from './parts/verified-mark';
import { benefits, domain, publisher, useVerification } from './parts/verification';
import { ViewSwitch, type View } from './parts/view-switch';

export default function AskedWhereYouWork() {
	const verification = useVerification();
	const [view, setView] = useState<View>('publisher');
	const [open, setOpen] = useState(false);
	const [added, setAdded] = useState(false);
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
							<Popover>
								<PopoverTrigger
									render={
										<button
											type="button"
											className="inline-flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
											aria-label={`About ${publisher.name}: verified`}
										/>
									}
								>
									<VerifiedMark />
								</PopoverTrigger>
								<PopoverContent className="w-72 text-sm">
									<p className="flex items-center gap-1.5 font-medium">
										<BadgeCheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" />
										Verified
									</p>
									<p className="mt-2 text-muted-foreground">
										{publisher.name} showed it owns {domain}, and Unicorn Email checked it on Nov
										14. Promotions with this mark come from the real {publisher.name}.
									</p>
								</PopoverContent>
							</Popover>
						</>
					}
				/>
			</SubscriberShell>
		);
	}

	return (
		<StudioShell title="Dashboard">
			<DesignControls>
				<StepControl verification={verification} />
				{switcher}
			</DesignControls>
			<div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6">
				{step === 'verified' ? (
					<p className="flex items-center gap-1.5 text-sm text-muted-foreground">
						<VerifiedMark />
						{publisher.name} is verified. Your sends go out without review.
					</p>
				) : (
					<Card>
						<CardHeader>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<CardTitle className="flex items-center gap-1.5">
									<BadgeCheckIcon className="size-5" />
									Get verified
								</CardTitle>
								{step === 'start' ? null : <StepBadge step={step} />}
							</div>
							<CardDescription>
								{step === 'review'
									? 'We found the record. An admin usually decides within a day.'
									: step === 'declined'
										? 'Not approved: Impersonation. Check the website is yours, then ask again.'
										: `Show that ${publisher.name} owns ${domain}.`}
							</CardDescription>
						</CardHeader>
						{step === 'review' ? null : (
							<CardContent className="grid gap-3">
								<ul className="list-disc space-y-1 ps-5 text-sm">
									{benefits.map((line) => (
										<li key={line}>{line}</li>
									))}
								</ul>
								<Button className="self-start" onClick={() => setOpen(true)}>
									{step === 'start'
										? 'Get verified'
										: step === 'declined'
											? 'Ask again'
											: 'Finish verifying'}
								</Button>
							</CardContent>
						)}
					</Card>
				)}
				<div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
					The rest of the dashboard (design 06) carries on below.
				</div>
			</div>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>Verify {domain}</DialogTitle>
						<DialogDescription>
							Add this where you manage your website, then check it.
						</DialogDescription>
					</DialogHeader>
					<DnsRecord />
					{step === 'missing' ? (
						<output className="block text-sm text-amber-700 dark:text-amber-400">
							We couldn’t find it yet. DNS changes can take up to an hour; try again soon.
						</output>
					) : null}
					<div className="flex items-center gap-2">
						<Checkbox
							id="added"
							checked={added}
							onCheckedChange={(value) => setAdded(value === true)}
						/>
						<Label htmlFor="added">I’ve added it</Label>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setOpen(false)}>
							Later
						</Button>
						<Button
							disabled={!added || step === 'checking'}
							onClick={() => {
								verification.check();
								setTimeout(() => setOpen(false), 900);
							}}
						>
							<RefreshCwIcon className={step === 'checking' ? 'motion-safe:animate-spin' : ''} />
							{step === 'checking' ? 'Checking…' : 'Check'}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</StudioShell>
	);
}

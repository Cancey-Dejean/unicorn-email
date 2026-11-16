'use client';

// 20 Follow links · Option 1: Share dialog
//
// Share in the studio's header opens one dialog: the link with Copy, a QR code to download, and a
// second tab with the follow button's code and how it looks. The link opens the brand's public
// page, where Follow (or Sign up to follow) already sits at the top.
//
// Mobbin references (researched through the Mobbin MCP):
// - Delphi — https://mobbin.com/screens/4bae6e7f-5782-4fb7-89fe-b6c85f99c44b
//   Taken: a QR code above the link and Copy, in one small dialog.
// - Wise — https://mobbin.com/screens/d4a38eea-c5a2-41ae-82f6-41502265ec29
//   Taken: Copy link and Download side by side under the code.
// - Substack — https://mobbin.com/screens/96f77f32-b1c0-4d4e-882d-592eb08a9d29
//   Taken: the shared page previewed as a card at the top of the dialog.
import { CheckIcon, DownloadIcon, MailIcon, PlusIcon, Share2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { cn } from '@/lib/utils';
import { Controls, type View } from './parts/controls';
import { CopyField } from './parts/copy-field';
import type { Visitor } from './parts/follow-page';
import { QrCode } from './parts/qr-code';
import {
	buttonClasses,
	buttonCode,
	buttonLabels,
	followLink,
	publisher,
	recentEmails
} from './parts/share';

export default function ShareDialog() {
	const [view, setView] = useState<View>('publisher');
	const [visitor, setVisitor] = useState<Visitor>('new');
	const [open, setOpen] = useState(false);
	// Shown open for review. Opened after mount: a dialog open on the first render skips its
	// opening animation and stays invisible.
	useEffect(() => {
		const frame = requestAnimationFrame(() => setOpen(true));
		return () => cancelAnimationFrame(frame);
	}, []);
	const controls = (
		<Controls view={view} onView={setView} visitor={visitor} onVisitor={setVisitor} />
	);

	if (view === 'visitor') {
		return (
			<>
				{controls}
				<BrandPage visitor={visitor} />
			</>
		);
	}

	return (
		<StudioShell
			title="Dashboard"
			actions={
				<Button size="sm" variant="outline" onClick={() => setOpen(true)}>
					<Share2Icon />
					Share
				</Button>
			}
		>
			{controls}
			<p className="mx-auto max-w-3xl p-4 text-sm text-muted-foreground md:p-6">
				Your dashboard, as today. Share is in the header.
			</p>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Share {publisher.name}</DialogTitle>
						<DialogDescription>
							Anyone with the link can follow you, signing up first if they’re new.
						</DialogDescription>
					</DialogHeader>
					<Tabs defaultValue="link" className="gap-4">
						<TabsList>
							<TabsTrigger value="link">Link</TabsTrigger>
							<TabsTrigger value="button">Button for your website</TabsTrigger>
						</TabsList>
						<TabsContent value="link" className="grid gap-4">
							<div className="flex items-center gap-3 rounded-lg border p-3">
								<PublisherAvatar publisher={publisher} className="size-10" />
								<div className="min-w-0 text-sm">
									<p className="font-medium">{publisher.name}</p>
									<p className="truncate text-muted-foreground">{publisher.description}</p>
								</div>
							</div>
							<QrCode className="mx-auto size-40 text-neutral-900" />
							<CopyField value={followLink} label="link" />
							<Button variant="outline" className="justify-self-center">
								<DownloadIcon />
								Download QR code
							</Button>
						</TabsContent>
						<TabsContent value="button" className="grid gap-4 text-sm">
							<div className="grid justify-items-center gap-2 rounded-lg border bg-muted/40 p-6">
								<span
									className={cn(
										'inline-block rounded-lg px-4 py-2.5 text-sm font-medium',
										buttonClasses.dark
									)}
								>
									{buttonLabels.follow}
								</span>
								<span className="text-xs text-muted-foreground">How it looks on your site</span>
							</div>
							<CopyField value={buttonCode()} label="button code" block />
							<p className="text-xs text-muted-foreground">
								Paste it where the button should go. It’s a plain link: no script of ours runs on
								your site.
							</p>
						</TabsContent>
					</Tabs>
				</DialogContent>
			</Dialog>
		</StudioShell>
	);
}

/** The brand's public page (design 12), where the link lands, with Follow at the top. */
function BrandPage({ visitor }: { visitor: Visitor }) {
	const [step, setStep] = useState<'start' | 'consent' | 'following'>('start');
	return (
		<main className="min-h-svh bg-background">
			<header className="border-b px-4 py-3 text-sm font-semibold md:px-6">Unicorn Email</header>
			<div className="mx-auto grid max-w-3xl gap-6 p-4 md:p-6">
				<div className="flex flex-wrap items-center gap-4">
					<PublisherAvatar publisher={publisher} className="size-14" />
					<div className="min-w-0 flex-1">
						<h1 className="text-xl font-semibold">{publisher.name}</h1>
						<p className="text-sm text-muted-foreground">
							{publisher.category} · {publisher.cadence}
						</p>
					</div>
					{step === 'following' ? (
						<Button variant="outline">
							<CheckIcon />
							Following
						</Button>
					) : (
						<Button onClick={() => setStep('consent')}>
							<PlusIcon />
							{visitor === 'new' ? 'Sign up to follow' : 'Follow'}
						</Button>
					)}
				</div>
				<p className="text-sm">{publisher.description}</p>
				{step === 'consent' ? (
					<div className="grid gap-3 rounded-md border p-4 text-sm">
						<p className="font-medium">Follow {publisher.name}?</p>
						<p className="text-muted-foreground">
							{visitor === 'new' ? 'Your account is ready. ' : ''}Their promotions arrive in your
							Unicorn Email inbox. Unfollow any time.
						</p>
						<div className="flex gap-2">
							<Button onClick={() => setStep('following')}>Follow</Button>
							<Button variant="ghost" onClick={() => setStep('start')}>
								Not now
							</Button>
						</div>
					</div>
				) : null}
				<section aria-labelledby="public" className="grid gap-2">
					<h2 id="public" className="text-sm font-medium">
						Public emails
					</h2>
					<ul className="grid gap-3 sm:grid-cols-2">
						{recentEmails.map((email) => (
							<li key={email.title} className="grid gap-2 rounded-lg border p-3 text-sm">
								<div className="flex h-24 items-center justify-center rounded-md bg-muted">
									<MailIcon className="size-5 text-muted-foreground" />
								</div>
								<span className="font-medium">{email.title}</span>
								<span className="text-xs text-muted-foreground">{email.sentOn}</span>
							</li>
						))}
					</ul>
				</section>
			</div>
		</main>
	);
}

'use client';

// Notification settings (design 23, option 2): the two channels, opened from Subscriptions'
// header or an email's settings link (`?notifications=settings`). Everything is
// saved as it changes.
import { useMutation, useQuery } from 'convex/react';
import { Settings2Icon, TriangleAlertIcon } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { api } from '@/convex/_generated/api';
import { timeZone } from '@/lib/push';
import { useBrowserPush, type EnableResult } from './use-browser-push';

export const contentNote =
	'Notices only: a promotion’s name and who sent it, with a link to read it here. Promotions themselves are never emailed.';

const frequencies = [
	{ value: 'instant', label: 'As soon as it arrives' },
	{ value: 'daily', label: 'Daily, at 8am' },
	{ value: 'weekly', label: 'Weekly, on Monday at 8am' }
] as const;

/** What to say when this browser couldn't be turned on. */
export const browserProblem: Record<Exclude<EnableResult, 'on'>, string> = {
	denied:
		'This browser blocks notifications from Unicorn Email. Allow them in the browser’s site settings, then try again.',
	unsupported: 'This browser can’t show notifications. Try another, or use email.',
	unavailable: 'Browser notifications aren’t available right now. Try again later.'
};

export function NotificationSettingsButton() {
	const params = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();
	const [open, setOpen] = useState(false);
	const linked = params.get('notifications') === 'settings';
	const close = (next: boolean) => {
		setOpen(next);
		if (!next && linked) router.replace(pathname);
	};
	return (
		<>
			<Button size="sm" variant="outline" onClick={() => setOpen(true)}>
				<Settings2Icon />
				Notification settings
			</Button>
			<NotificationSettingsDialog open={open || linked} onOpenChange={close} />
		</>
	);
}

function NotificationSettingsDialog({
	open,
	onOpenChange
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Notification settings</DialogTitle>
					<DialogDescription>{contentNote}</DialogDescription>
				</DialogHeader>
				{open ? <Channels /> : null}
				<DialogFooter>
					<Button onClick={() => onOpenChange(false)}>Done</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function Channels() {
	const settings = useQuery(api.notifications.settings);
	const update = useMutation(api.notifications.updateSettings);
	const browser = useBrowserPush();
	const [problem, setProblem] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	if (settings === undefined) {
		return <output className="text-sm text-muted-foreground">Loading your settings…</output>;
	}

	const setBrowser = async (on: boolean) => {
		setBusy(true);
		setProblem(null);
		try {
			if (on) {
				const result = await browser.enable();
				if (result !== 'on') return setProblem(browserProblem[result]);
				await update({ browser: true, timeZone: timeZone() });
			} else {
				await update({ browser: false });
				await browser.disable();
			}
		} finally {
			setBusy(false);
		}
	};

	const blocked = browser.permission === 'denied';
	const elsewhere = settings.browser && !browser.subscribed && !blocked;

	return (
		<div className="grid gap-4">
			<div className="grid gap-3">
				<div className="flex items-start justify-between gap-4">
					<div className="grid gap-0.5">
						<Label htmlFor="digest">Email notifications</Label>
						<p className="text-sm text-muted-foreground">
							{settings.digest && settings.frequency === 'instant'
								? `An email for each promotion that arrives, sent to ${settings.email ?? 'your email address'}.`
								: `A list of what arrived, sent to ${settings.email ?? 'your email address'}. Skipped when nothing did.`}
						</p>
					</div>
					<Switch
						id="digest"
						checked={settings.digest}
						onCheckedChange={(digest) => void update({ digest, timeZone: timeZone() })}
					/>
				</div>
				{settings.digest ? (
					<div className="flex items-center gap-2 text-sm">
						<span className="text-muted-foreground" id="digest-when">
							Send it
						</span>
						<Select
							value={settings.frequency}
							onValueChange={(value) =>
								void update({
									frequency: value as (typeof frequencies)[number]['value'],
									timeZone: timeZone()
								})
							}
							items={frequencies}
						>
							<SelectTrigger size="sm" className="w-56" aria-labelledby="digest-when">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{frequencies.map((f) => (
									<SelectItem key={f.value} value={f.value}>
										{f.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				) : null}
			</div>
			<Separator />
			<div className="grid gap-3">
				<div className="flex items-start justify-between gap-4">
					<div className="grid gap-0.5">
						<Label htmlFor="browser">Browser notifications</Label>
						<p className="text-sm text-muted-foreground">
							{browser.subscribed
								? 'A notice on this computer when a promotion arrives.'
								: 'A notice on this computer when a promotion arrives. Your browser will ask first.'}
						</p>
					</div>
					<Switch
						id="browser"
						checked={settings.browser && !blocked}
						disabled={busy || blocked || browser.permission === 'unsupported'}
						onCheckedChange={(on) => void setBrowser(on)}
					/>
				</div>
				{blocked ? <Problem>{browserProblem.denied}</Problem> : null}
				{browser.permission === 'unsupported' ? (
					<Problem>{browserProblem.unsupported}</Problem>
				) : null}
				{elsewhere && browser.permission !== 'unsupported' ? (
					<div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted p-3 text-sm">
						<span>On for another browser, not this one.</span>
						<Button
							size="sm"
							variant="outline"
							disabled={busy}
							onClick={() => void setBrowser(true)}
						>
							Use this browser too
						</Button>
					</div>
				) : null}
				{problem ? <Problem>{problem}</Problem> : null}
			</div>
		</div>
	);
}

export function Problem({ children }: { children: React.ReactNode }) {
	return (
		<output className="flex gap-2 rounded-md bg-muted p-3 text-sm">
			<TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span>{children}</span>
		</output>
	);
}

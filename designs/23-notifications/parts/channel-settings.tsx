'use client';

// The two channels as rows, each a switch with what it does (Later's Email / Push sections,
// Vanta's "Send this email Daily"). The browser row shows what the browser itself says: not asked
// yet, allowed, or blocked in its settings, which only the subscriber can undo.
import { TriangleAlertIcon } from 'lucide-react';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { frequencyInfo, subscriberEmail, type Frequency, type NotifyState } from './notify';

const frequencies: Frequency[] = ['daily', 'weekly'];

export function DigestSetting({ state }: { state: NotifyState }) {
	return (
		<div className="grid gap-3">
			<div className="flex items-start justify-between gap-4">
				<div className="grid gap-0.5">
					<Label htmlFor="digest">Email digest</Label>
					<p className="text-sm text-muted-foreground">
						A list of what arrived, sent to {subscriberEmail}. Skipped when nothing did.
					</p>
				</div>
				<Switch id="digest" checked={state.digest} onCheckedChange={state.setDigest} />
			</div>
			{state.digest ? (
				<div className="flex items-center gap-2 text-sm">
					<span className="text-muted-foreground" id="digest-when">
						Send it
					</span>
					<Select
						value={state.frequency}
						onValueChange={(value) => state.setFrequency(value as Frequency)}
						items={frequencies.map((f) => ({ value: f, label: frequencyInfo[f] }))}
					>
						<SelectTrigger size="sm" className="w-56" aria-labelledby="digest-when">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{frequencies.map((f) => (
								<SelectItem key={f} value={f}>
									{frequencyInfo[f]}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			) : null}
		</div>
	);
}

export function BrowserSetting({ state }: { state: NotifyState }) {
	const blocked = state.permission === 'denied';
	return (
		<div className="grid gap-3">
			<div className="flex items-start justify-between gap-4">
				<div className="grid gap-0.5">
					<Label htmlFor="browser">Browser notifications</Label>
					<p className="text-sm text-muted-foreground">
						{state.permission === 'default'
							? 'A notice on this computer when a promotion arrives. Your browser will ask first.'
							: 'A notice on this computer when a promotion arrives. Only this browser.'}
					</p>
				</div>
				<Switch
					id="browser"
					checked={state.browser && !blocked}
					disabled={blocked}
					onCheckedChange={state.setBrowser}
				/>
			</div>
			{blocked ? (
				<p className="flex gap-2 rounded-md bg-muted p-3 text-sm">
					<TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					<span>
						This browser blocks notifications from Unicorn Email. Allow them in the browser’s site
						settings, then come back.
					</span>
				</p>
			) : null}
		</div>
	);
}

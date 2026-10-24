'use client';

// The small pieces every publish-flow option uses.
import { CheckIcon, UsersIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { isStage, stages, type PublishFlow } from './publish-flow';

/** The audience is only ever a total. No names, no list. */
export function AudienceLine({ flow }: { flow: PublishFlow }) {
	return (
		<div className="flex items-start gap-3 text-sm">
			<UsersIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
			<p>
				<span className="font-medium tabular-nums">{flow.audienceLabel} followers</span> of{' '}
				{flow.publisher.name} will receive it.
				<span className="block text-muted-foreground">
					Counted again when it goes out, so anyone who unfollows before then is skipped.
				</span>
			</p>
		</div>
	);
}

/** States plainly what cannot be undone, in the same words wherever the confirmation appears. */
export function ConfirmText({ flow }: { flow: PublishFlow }) {
	const followers = (
		<span className="font-medium tabular-nums">{flow.audienceLabel} followers</span>
	);
	return (
		<div>
			<p className="text-sm">
				{flow.when === 'now' ? (
					<>This starts delivering straight away to {followers}.</>
				) : (
					<>
						This goes out {flow.whenLabel} to everyone following then, about {followers}.
					</>
				)}
			</p>
			<p className="mt-2 text-sm text-muted-foreground">
				{flow.when === 'now'
					? 'A copy that has been delivered cannot be changed or taken back. You can pause the rest while it is still going out.'
					: 'You can change or cancel it until it starts. After that, delivered copies cannot be changed or taken back.'}
			</p>
		</div>
	);
}

export function TestSend({ flow }: { flow: PublishFlow }) {
	return flow.testSent ? (
		<output className="flex items-center gap-1.5 text-sm text-muted-foreground">
			<CheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" /> Test sent to your own
			inbox.
		</output>
	) : (
		<Button variant="link" className="h-auto justify-start p-0" onClick={flow.sendTest}>
			Send a test to my inbox first
		</Button>
	);
}

const choices = [
	{ value: 'now', title: 'Now', hint: 'Starts as soon as you confirm' },
	{ value: 'later', title: 'Later', hint: 'Pick a date and time' }
] as const;

/** Now or later, as two plain choices; the date and time appear only when they are needed. */
export function WhenChoice({ flow }: { flow: PublishFlow }) {
	return (
		<fieldset className="grid gap-3">
			<legend className="sr-only">When to publish</legend>
			<div className="grid grid-cols-2 gap-2">
				{choices.map((choice) => (
					<label
						key={choice.value}
						className={cn(
							'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
							flow.when === choice.value && 'border-primary bg-accent/50'
						)}
					>
						<input
							type="radio"
							name="publish-when"
							className="sr-only"
							value={choice.value}
							checked={flow.when === choice.value}
							onChange={() => flow.setWhen(choice.value)}
						/>
						<span className="block font-medium">{choice.title}</span>
						<span className="block text-muted-foreground">{choice.hint}</span>
					</label>
				))}
			</div>
			{flow.when === 'later' ? (
				<>
					<div className="grid grid-cols-2 gap-2">
						<div className="grid gap-1.5">
							<Label htmlFor="publish-date">Date</Label>
							<Input
								id="publish-date"
								type="date"
								value={flow.date}
								onChange={(event) => flow.setDate(event.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="publish-time">Time</Label>
							<Input
								id="publish-time"
								type="time"
								value={flow.time}
								onChange={(event) => flow.setTime(event.target.value)}
							/>
						</div>
					</div>
					<p className="text-xs text-muted-foreground">Your time zone, Eastern Time.</p>
				</>
			) : null}
		</fieldset>
	);
}

/** Design-review control for jumping to any point in the flow. Not part of the app. */
export function StagePicker({ flow }: { flow: PublishFlow }) {
	return (
		<Select value={flow.stage} onValueChange={(value) => isStage(value) && flow.setStage(value)}>
			<SelectTrigger
				size="sm"
				className="w-44 border-dashed bg-background"
				aria-label="Stage to preview"
			>
				Stage: {stages.find((s) => s.value === flow.stage)?.label}
			</SelectTrigger>
			<SelectContent>
				{stages.map((stage) => (
					<SelectItem key={stage.value} value={stage.value}>
						{stage.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

/** The confirm action's wording follows the choice. */
export const actionLabel = (flow: PublishFlow) =>
	flow.when === 'now' ? 'Publish now' : 'Schedule';

export const confirmTitle = (flow: PublishFlow) =>
	flow.when === 'now' ? 'Publish now?' : `Schedule for ${flow.whenLabel}?`;

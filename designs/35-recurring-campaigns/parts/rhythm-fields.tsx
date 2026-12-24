'use client';

// How often, from when, and at what time. The same three fields wherever a schedule is set.
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { addDays, rhythms, today, type Rhythm } from './schedule';

export type Schedule = { rhythm: Rhythm; first: string; time: string };

export function RhythmFields({
	value,
	onChange,
	why
}: {
	value: Schedule;
	onChange: (schedule: Schedule) => void;
	/** What's wrong with the date or time, if anything. */
	why: string | null;
}) {
	return (
		<div className="grid gap-3">
			<div className="grid gap-1.5">
				<Label htmlFor="rhythm">How often</Label>
				<Select
					items={rhythms}
					value={value.rhythm}
					onValueChange={(rhythm) => rhythm && onChange({ ...value, rhythm })}
				>
					<SelectTrigger id="rhythm" className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{rhythms.map((r) => (
							<SelectItem key={r.value} value={r.value}>
								{r.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="grid grid-cols-2 gap-2">
				<div className="grid gap-1.5">
					<Label htmlFor="first">First one</Label>
					<Input
						id="first"
						type="date"
						min={addDays(today, 1)}
						value={value.first}
						aria-invalid={why !== null}
						aria-describedby={why ? 'schedule-why' : undefined}
						onChange={(event) => onChange({ ...value, first: event.target.value })}
					/>
				</div>
				<div className="grid gap-1.5">
					<Label htmlFor="time">Time</Label>
					<Input
						id="time"
						type="time"
						value={value.time}
						onChange={(event) => onChange({ ...value, time: event.target.value })}
					/>
				</div>
			</div>
			{why ? (
				<p id="schedule-why" className="text-xs text-destructive">
					{why}
				</p>
			) : (
				<p className="text-xs text-muted-foreground">Your time zone, Eastern Time.</p>
			)}
		</div>
	);
}

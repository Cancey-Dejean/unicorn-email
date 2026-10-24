'use client';

// Design-review control for stepping through the states. Not part of the app.
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger
} from '@/components/ui/select';
import { states } from './states';

export function StatePicker({
	value,
	onChange
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	const current = states.find((s) => s.key === value);
	return (
		<Select value={value} onValueChange={(next) => typeof next === 'string' && onChange(next)}>
			<SelectTrigger size="sm" className="w-36 sm:w-48" aria-label="State to preview">
				{current?.label}
			</SelectTrigger>
			<SelectContent>
				{(['inbox', 'reader'] as const).map((area) => (
					<SelectGroup key={area}>
						<SelectLabel className="capitalize">{area}</SelectLabel>
						{states
							.filter((s) => s.area === area)
							.map((item) => (
								<SelectItem key={item.key} value={item.key}>
									{item.label}
								</SelectItem>
							))}
					</SelectGroup>
				))}
			</SelectContent>
		</Select>
	);
}

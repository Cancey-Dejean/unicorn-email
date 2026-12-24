'use client';

// The Publish panel's Subject field (08), and the button that turns it into a test.
import { PlusIcon, XIcon } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Letter } from './letter';
import { letters, maxSubject, subjects } from './subjects';

export function SubjectFields({
	value,
	onChange,
	max = 2
}: {
	value: string[];
	onChange: (value: string[]) => void;
	/** How many subjects can be tested at once. */
	max?: number;
}) {
	const id = useId();
	const testing = value.length > 1;
	return (
		<div className="grid gap-3">
			{value.map((subject, index) => (
				<div key={letters[index]} className="grid gap-1.5">
					<Label htmlFor={`${id}-${index}`}>
						{testing ? `Subject ${letters[index]}` : 'Subject'}
					</Label>
					<div className="flex items-center gap-2">
						{testing ? <Letter index={index} /> : null}
						<Input
							id={`${id}-${index}`}
							value={subject}
							maxLength={maxSubject}
							onChange={(event) =>
								onChange(value.map((old, i) => (i === index ? event.target.value : old)))
							}
						/>
						{index > 0 ? (
							<Button
								size="icon-sm"
								variant="ghost"
								aria-label={`Remove subject ${letters[index]}`}
								onClick={() => onChange(value.filter((_, i) => i !== index))}
							>
								<XIcon />
							</Button>
						) : null}
					</div>
				</div>
			))}
			{value.length < max ? (
				<Button
					size="sm"
					variant="outline"
					className="justify-self-start"
					// Filled in for review; empty in the app.
					onClick={() => onChange([...value, subjects[value.length]])}
				>
					<PlusIcon />
					{testing ? 'Add another subject' : 'Test a second subject'}
				</Button>
			) : null}
		</div>
	);
}

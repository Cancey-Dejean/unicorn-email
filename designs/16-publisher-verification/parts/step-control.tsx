'use client';

// For reviewing the design: jump straight to any point in the request.
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { stepLabels, steps, type Verification } from './verification';

export function StepControl({ verification }: { verification: Verification }) {
	return (
		<Select
			value={verification.step}
			onValueChange={(value) => value && verification.setStep(value as never)}
		>
			<SelectTrigger size="sm" aria-label="Show the request at" className="w-44">
				{stepLabels[verification.step]}
			</SelectTrigger>
			<SelectContent>
				{steps.map((step) => (
					<SelectItem key={step} value={step}>
						{stepLabels[step]}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

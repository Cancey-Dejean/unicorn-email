'use client';

// Design-review control for jumping to any screen in the flow. Not part of the app.
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { isStage, stages, type AuthFlow } from './auth-flow';

export function StagePicker({ flow }: { flow: AuthFlow }) {
	return (
		<div className="fixed end-3 bottom-3 z-40">
			<Select value={flow.stage} onValueChange={(value) => isStage(value) && flow.setStage(value)}>
				<SelectTrigger
					size="sm"
					className="border-dashed bg-background"
					aria-label="Screen to preview"
				>
					Screen: {stages.find((s) => s.value === flow.stage)?.label}
				</SelectTrigger>
				<SelectContent>
					{stages.map((stage) => (
						<SelectItem key={stage.value} value={stage.value}>
							{stage.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

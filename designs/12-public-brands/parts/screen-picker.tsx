'use client';

// Design-review controls for jumping to any screen and switching who is looking. Not part of
// the app.
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { screens, viewers, type BrandsState } from './brands-state';

export function ScreenPicker({ state }: { state: BrandsState }) {
	return (
		<div className="fixed end-3 bottom-3 z-40 flex flex-wrap justify-end gap-2">
			{state.screen !== 'studio' ? (
				<Select
					value={state.viewer}
					onValueChange={(value) => {
						const viewer = viewers.find((v) => v.value === value);
						if (viewer) state.setViewer(viewer.value);
					}}
				>
					<SelectTrigger
						size="sm"
						className="border-dashed bg-background dark:bg-background"
						aria-label="Who is looking"
					>
						As: {viewers.find((v) => v.value === state.viewer)?.label}
					</SelectTrigger>
					<SelectContent>
						{viewers.map((viewer) => (
							<SelectItem key={viewer.value} value={viewer.value}>
								{viewer.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			) : null}
			<Select
				value={state.screen}
				onValueChange={(value) => {
					const screen = screens.find((s) => s.value === value);
					if (screen) state.setScreen(screen.value);
				}}
			>
				<SelectTrigger
					size="sm"
					className="border-dashed bg-background dark:bg-background"
					aria-label="Screen to preview"
				>
					Screen: {screens.find((s) => s.value === state.screen)?.label}
				</SelectTrigger>
				<SelectContent>
					{screens.map((screen) => (
						<SelectItem key={screen.value} value={screen.value}>
							{screen.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

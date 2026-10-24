'use client';

// Live preview. The presets change the width of the frame's container, so the promotion's own
// breakpoints and container queries respond exactly as they will in the inbox.
import { PromotionFrame } from '@/components/promotion-frame';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { isWidthPreset, widthPresets, type Editor } from './editor-state';

export function Preview({ editor, className }: { editor: Editor; className?: string }) {
	return (
		<div className={cn('flex h-full min-h-0 flex-col', className)}>
			<div className="flex h-10 shrink-0 items-center gap-2 border-b px-2">
				<ToggleGroup
					size="sm"
					variant="outline"
					spacing={0}
					value={[editor.preset]}
					onValueChange={(value) => isWidthPreset(value[0]) && editor.setPreset(value[0])}
					aria-label="Preview width"
				>
					{widthPresets.map((preset) => (
						<ToggleGroupItem key={preset.value} value={preset.value} className="text-xs">
							{preset.label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				{editor.preset === 'custom' ? (
					<div className="flex items-center gap-1 text-xs text-muted-foreground">
						<Input
							type="number"
							min={240}
							max={1600}
							className="h-7 w-20"
							aria-label="Custom width in pixels"
							value={editor.customWidth}
							onChange={(event) => editor.setCustomWidth(Number(event.target.value))}
						/>
						px
					</div>
				) : null}
				<span className="ms-auto text-xs text-muted-foreground tabular-nums">
					{editor.width ? `${editor.width} px wide` : 'Full width'}
				</span>
			</div>
			<div className="flex min-h-0 flex-1 justify-center overflow-x-auto bg-muted p-3">
				<div
					className="h-full max-w-none shrink-0 overflow-hidden rounded-lg border bg-background shadow-xs"
					style={{ width: editor.width ? `${editor.width}px` : '100%' }}
				>
					<PromotionFrame promotion={editor.promotion} title={`Live preview of ${editor.name}`} />
				</div>
			</div>
		</div>
	);
}

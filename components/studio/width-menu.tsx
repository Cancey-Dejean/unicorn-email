'use client';

// The one width control in the editor's bar (design 07, option 4): a dropdown of presets that
// changes the width of the preview frame's container, not a zoom.
import {
	MaximizeIcon,
	PanelRightIcon,
	RulerIcon,
	SmartphoneIcon,
	TabletIcon,
	type LucideIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	clampPreviewWidth,
	isWidthPreset,
	maxPreviewWidth,
	minPreviewWidth,
	previewFrameWidth,
	widthPresets,
	type PreviewWidth,
	type WidthPreset
} from '@/lib/preview-width';

const presetIcons: Record<WidthPreset, LucideIcon> = {
	pane: PanelRightIcon,
	immersive: MaximizeIcon,
	tablet: TabletIcon,
	mobile: SmartphoneIcon,
	custom: RulerIcon
};

export function WidthMenu({
	value,
	onChange
}: {
	value: PreviewWidth;
	onChange: (next: PreviewWidth) => void;
}) {
	const preset = widthPresets.find((option) => option.value === value.preset) ?? widthPresets[0];
	const PresetIcon = presetIcons[preset.value];
	const width = previewFrameWidth(value);
	const size = width ? `${width} px` : 'Full width';

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="outline"
						size="sm"
						className="w-56 justify-start rounded-full bg-background font-normal max-lg:w-auto"
						aria-label={`Preview width: ${preset.label} ${size}`}
					/>
				}
			>
				<PresetIcon className="text-muted-foreground" />
				<span className="max-sm:sr-only">{preset.label}</span>{' '}
				<span className="ms-auto text-muted-foreground tabular-nums max-lg:hidden">{size}</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="center" className="w-56">
				<DropdownMenuRadioGroup
					value={value.preset}
					onValueChange={(next) => isWidthPreset(next) && onChange({ ...value, preset: next })}
				>
					{widthPresets.map((option) => (
						<DropdownMenuRadioItem
							key={option.value}
							value={option.value}
							// A preset is done in one click; Custom stays open for its width field.
							closeOnClick={option.value !== 'custom'}
						>
							{option.label}
							<span className="ms-auto text-xs text-muted-foreground tabular-nums">
								{option.value === 'custom'
									? `${clampPreviewWidth(value.custom)} px`
									: option.width
										? `${option.width} px`
										: 'Full'}
							</span>
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
				{value.preset === 'custom' ? (
					<>
						<DropdownMenuSeparator />
						<div className="flex items-center gap-2 p-2">
							<Label htmlFor="custom-width" className="text-xs font-normal">
								Width
							</Label>
							<Input
								id="custom-width"
								type="number"
								min={minPreviewWidth}
								max={maxPreviewWidth}
								className="h-8"
								value={value.custom || ''}
								// Keys typed here are for the field, not the menu's typeahead.
								onKeyDown={(event) => event.key !== 'Escape' && event.stopPropagation()}
								onChange={(event) => onChange({ ...value, custom: event.target.valueAsNumber })}
								onBlur={() => onChange({ ...value, custom: clampPreviewWidth(value.custom) })}
							/>
							<span className="text-xs text-muted-foreground">px</span>
						</div>
					</>
				) : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

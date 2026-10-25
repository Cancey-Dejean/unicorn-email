// The studio preview's width presets (issue 45). A preset sets the width of the frame's
// container, not a zoom, so the promotion's own media and container queries respond exactly as
// they will for a reader at that width.

/**
 * The inbox reading pane's frame width: the 672 px sheet (`PaneSheet` in reading-pane.tsx) less
 * its 1 px edge, 16 px of padding each side and the frame's 1 px border each side. The inbox e2e
 * test measures it, so the two can't drift apart.
 */
export const paneFrameWidth = 637;

export const minPreviewWidth = 240;
export const maxPreviewWidth = 1600;

export const widthPresets = [
	{ value: 'pane', label: 'Pane', width: paneFrameWidth },
	{ value: 'immersive', label: 'Immersive', width: null },
	{ value: 'tablet', label: 'Tablet', width: 768 },
	{ value: 'mobile', label: 'Mobile', width: 375 },
	{ value: 'custom', label: 'Custom', width: null }
] as const;

export type WidthPreset = (typeof widthPresets)[number]['value'];
export const isWidthPreset = (value: unknown): value is WidthPreset =>
	widthPresets.some((preset) => preset.value === value);

export type PreviewWidth = {
	preset: WidthPreset;
	/** What was typed for Custom. May be out of range or empty while typing. */
	custom: number;
};

export const defaultPreviewWidth: PreviewWidth = { preset: 'pane', custom: 520 };

/** A typed custom width brought into range; anything unreadable falls back to the default. */
export function clampPreviewWidth(width: number): number {
	if (!Number.isFinite(width) || width <= 0) return defaultPreviewWidth.custom;
	return Math.min(maxPreviewWidth, Math.max(minPreviewWidth, Math.round(width)));
}

/** The frame's width in pixels, or `null` to fill the canvas (Immersive). */
export function previewFrameWidth({ preset, custom }: PreviewWidth): number | null {
	if (preset === 'custom') return clampPreviewWidth(custom);
	return widthPresets.find((option) => option.value === preset)?.width ?? null;
}

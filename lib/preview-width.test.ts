import { describe, expect, test } from 'vite-plus/test';
import {
	clampPreviewWidth,
	isWidthPreset,
	maxPreviewWidth,
	minPreviewWidth,
	paneFrameWidth,
	previewFrameWidth
} from './preview-width';

describe('preview width', () => {
	test('each preset gives its width; Immersive fills the canvas', () => {
		expect(previewFrameWidth({ preset: 'pane', custom: 520 })).toBe(paneFrameWidth);
		expect(previewFrameWidth({ preset: 'tablet', custom: 520 })).toBe(768);
		expect(previewFrameWidth({ preset: 'mobile', custom: 520 })).toBe(375);
		expect(previewFrameWidth({ preset: 'immersive', custom: 520 })).toBeNull();
		expect(previewFrameWidth({ preset: 'custom', custom: 520 })).toBe(520);
	});

	test('a custom width is kept in range and whole', () => {
		expect(clampPreviewWidth(12)).toBe(minPreviewWidth);
		expect(clampPreviewWidth(99_999)).toBe(maxPreviewWidth);
		expect(clampPreviewWidth(480.6)).toBe(481);
		// An emptied field reads as 0 or NaN; the frame keeps a sensible width.
		expect(clampPreviewWidth(0)).toBe(520);
		expect(clampPreviewWidth(Number.NaN)).toBe(520);
	});

	test('only the five presets are accepted', () => {
		expect(isWidthPreset('tablet')).toBe(true);
		expect(isWidthPreset('desktop')).toBe(false);
		expect(isWidthPreset(undefined)).toBe(false);
	});
});

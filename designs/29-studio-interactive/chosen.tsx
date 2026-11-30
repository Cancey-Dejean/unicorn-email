'use client';

// 29 Interactive studio · Chosen: option 1 with option 3's editing in the preview
//
// The owner's pick: option 1's components panel down the right (components in slot order,
// Insert, then a component's props with its notes for designers a tab away, and problems at the
// top of the panel), with option 3's outlines in the preview. Each component in the interactive
// preview is outlined with its name on hover, and clicking one opens it in the panel.
//
// Mobbin references: option 1's (Klaviyo, Subframe, Copy.ai), and from option 3:
// - MagicPath — https://mobbin.com/screens/a2a58a42-bc0d-4ad2-9832-e3510ffbbc62
//   Taken: a visual edit mode over the preview, the chosen element outlined with its name.
// - Framer — https://mobbin.com/screens/582f59ab-0756-4e52-8fb1-34e79292d8f3
//   Taken: the component's name in a small tab on its outline, in the canvas itself.
import { ComponentsPanelEditor } from './option-1';

export default function PanelWithEditingInThePreview() {
	return <ComponentsPanelEditor editInPreview />;
}

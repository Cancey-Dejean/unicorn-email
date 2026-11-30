// The parent page's script in the preview tests (issue 77): the app's real
// `InteractivePromotionFrame` as the studio uses it, with `onSelect` and `onStatus` recording what
// it accepts in `window.studioLog`, and `window.setReducedMotion` for the Reduced motion switch.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { InteractivePromotionFrame } from '@/components/interactive-promotion-frame';

const src = (window as unknown as { previewSrc: string }).previewSrc;
const log = { selects: [] as number[], statuses: [] as unknown[] };

function Studio() {
	const [reducedMotion, setReducedMotion] = useState(false);
	Object.assign(window, { setReducedMotion });
	return (
		<div style={{ width: 600 }}>
			<InteractivePromotionFrame
				src={src}
				title="Interactive preview"
				reducedMotion={reducedMotion || undefined}
				onSelect={(slot) => log.selects.push(slot)}
				onStatus={(status) => log.statuses.push(status)}
			/>
		</div>
	);
}

Object.assign(window, { studioLog: log });
createRoot(document.getElementById('app')!).render(<Studio />);

// The parent page's script in the kill-switch tests: the app's real `PromotionView`, rendered
// with whatever interactive link the test gives in `window.interactiveLink` (null is what the
// link queries return with the flag off), so the tests can see which frame it draws.
import { createRoot } from 'react-dom/client';
import { PromotionView } from '@/components/promotion-view';

const link = (window as unknown as { interactiveLink: { url: string } | null }).interactiveLink;
createRoot(document.getElementById('app')!).render(
	<div style={{ width: 600, height: 400 }}>
		<PromotionView
			promotion={{ html: '<h1>Static fallback</h1>', css: '' }}
			title="Promotion from Alder & Oak: Sale"
			frame={{ src: null }}
			interactive={link}
		/>
	</div>
);

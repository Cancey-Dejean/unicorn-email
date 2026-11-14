import type { Metadata } from 'next';
import { ModerationQueue } from '@/components/admin/moderation-queue';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Moderation · Unicorn Email' };

// The moderation queue (issue 64): sends held for review, reported promotions and promotions
// the prepublish checks flagged, one at a time. SuperAdmins only, as the admin layout checks.
export default function ModerationPage() {
	return (
		<>
			<SiteHeader title="Moderation" />
			<WhenAuthenticated fallback={null}>
				<ModerationQueue />
			</WhenAuthenticated>
		</>
	);
}

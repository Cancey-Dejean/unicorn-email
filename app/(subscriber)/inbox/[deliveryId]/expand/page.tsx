import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ImmersiveReader } from '@/components/inbox/immersive-reader';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';

const loading = <div className="h-svh" aria-busy="true" />;

export const metadata: Metadata = { title: 'Promotion · Unicorn Email' };

// Outside the sidebar shell: the promotion fills the screen. Signed-out visitors are sent to
// sign in by `proxy.ts`; `inbox.get` only returns the caller's own delivery.
export default function ImmersiveReaderPage() {
	return (
		<Suspense fallback={loading}>
			<WhenAuthenticated fallback={loading}>
				<ImmersiveReader />
			</WhenAuthenticated>
		</Suspense>
	);
}

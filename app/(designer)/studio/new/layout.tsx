import { Suspense } from 'react';
import { AreaGuard } from '@/components/app-shell';

// Members of a publisher only, as in the studio shell; every Convex function checks again.
export default function NewPromotionLayout({ children }: { children: React.ReactNode }) {
	return (
		<Suspense>
			<AreaGuard area="studio">{children}</AreaGuard>
		</Suspense>
	);
}

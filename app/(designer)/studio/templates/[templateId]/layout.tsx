import { Suspense } from 'react';
import { AreaGuard } from '@/components/app-shell';
import { EditorSkeleton } from '@/components/studio/template-editor';

// Members of a publisher only, as in the studio shell; every Convex function checks again.
export default function EditorLayout({ children }: { children: React.ReactNode }) {
	return (
		<Suspense fallback={<EditorSkeleton />}>
			<AreaGuard area="studio">{children}</AreaGuard>
		</Suspense>
	);
}

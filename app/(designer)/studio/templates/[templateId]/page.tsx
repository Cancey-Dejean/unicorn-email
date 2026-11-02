import type { Metadata } from 'next';
import { Suspense } from 'react';
import { WhenAuthenticated } from '@/components/inbox/when-authenticated';
import { TemplateEditorPage } from '@/components/studio/template-editor-page';
import { EditorSkeleton } from '@/components/studio/template-editor';

export const metadata: Metadata = { title: 'Editor · Studio · Unicorn Email' };

// The studio editor (issue 42), outside the sidebar shell. `templates.get` refuses a template
// of a publisher the caller isn't a member of; the error boundary beside this says so.
export default function TemplateEditorRoute() {
	return (
		<Suspense fallback={<EditorSkeleton />}>
			<WhenAuthenticated fallback={<EditorSkeleton />}>
				<TemplateEditorPage />
			</WhenAuthenticated>
		</Suspense>
	);
}

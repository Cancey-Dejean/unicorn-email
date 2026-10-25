'use client';

import { useParams } from 'next/navigation';
import { TemplateEditorScreen } from './template-editor';

/** The editor for the template in the URL, started afresh for each template. */
export function TemplateEditorPage() {
	const { templateId } = useParams<{ templateId: string }>();
	return <TemplateEditorScreen key={templateId} templateId={templateId} />;
}

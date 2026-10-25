import { AppShell } from '@/components/app-shell';

// Members of a publisher only; anyone else is sent to their landing page. The editor
// (`studio/templates/[templateId]`) sits outside this group: it fills the screen without the
// sidebar, behind the same check.
export default function DesignerLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="studio">{children}</AppShell>;
}

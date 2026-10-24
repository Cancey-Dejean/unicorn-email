import { AppShell } from '@/components/app-shell';

// Members of a publisher only; anyone else is sent to their landing page.
export default function DesignerLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="studio">{children}</AppShell>;
}

import { AppShell } from '@/components/app-shell';

// SuperAdmins only; anyone else is sent to their landing page.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="admin">{children}</AppShell>;
}

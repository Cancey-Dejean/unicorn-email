import { AppShell } from '@/components/app-shell';

// Whoever answers a brand's reports, Site Moderators and SuperAdmins; anyone else is sent to their
// landing page.
export default function ModeratorLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="moderation">{children}</AppShell>;
}

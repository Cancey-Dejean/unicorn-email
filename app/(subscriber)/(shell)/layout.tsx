import { AppShell } from '@/components/app-shell';

// Everyone signed in is a subscriber. The immersive reader (`inbox/[deliveryId]/expand`) sits
// outside this group: it fills the screen without the sidebar.
export default function SubscriberLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="inbox">{children}</AppShell>;
}

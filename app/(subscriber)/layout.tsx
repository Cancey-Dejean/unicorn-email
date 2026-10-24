import { AppShell } from '@/components/app-shell';

// Everyone signed in is a subscriber.
export default function SubscriberLayout({ children }: { children: React.ReactNode }) {
	return <AppShell area="inbox">{children}</AppShell>;
}

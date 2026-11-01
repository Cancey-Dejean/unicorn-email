import { PublicShell } from '@/components/app-shell';

// The public brand pages (issue 165): open to everyone, so `proxy.ts` leaves them out of its
// private matcher. What they show comes only from the `brands` queries, which return nothing
// a visitor may not read (PLAN.md, "Authorization rules" 6).
export default function BrandsLayout({ children }: { children: React.ReactNode }) {
	return <PublicShell>{children}</PublicShell>;
}

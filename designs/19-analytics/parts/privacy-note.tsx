// How the numbers are kept anonymous, said the same way in every option.
import { ShieldCheckIcon } from 'lucide-react';

export function PrivacyNote() {
	return (
		<p className="flex gap-2 text-xs text-muted-foreground">
			<ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0" />
			<span>
				Totals only. You never see who opened, favorited or unfollowed, and any number from fewer
				than 10 people is hidden.
			</span>
		</p>
	);
}

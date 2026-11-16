'use client';

// What can be done with an invite still waiting: email it again, copy its link to send another
// way (if the email went to spam, say), or withdraw it.
import { CheckIcon, CopyIcon, MailIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function InviteActions({ email, onWithdraw }: { email: string; onWithdraw: () => void }) {
	const [resent, setResent] = useState(false);
	return (
		<span className="flex items-center gap-1">
			<Button size="sm" variant="outline" disabled={resent} onClick={() => setResent(true)}>
				{resent ? <CheckIcon /> : <MailIcon />}
				{resent ? 'Emailed again' : 'Resend email'}
			</Button>
			<Button size="icon-sm" variant="ghost" aria-label={`Copy the invite link for ${email}`}>
				<CopyIcon />
			</Button>
			<Button
				size="icon-sm"
				variant="ghost"
				aria-label={`Withdraw the invite to ${email}`}
				onClick={onWithdraw}
			>
				<XIcon />
			</Button>
		</span>
	);
}

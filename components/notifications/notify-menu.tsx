'use client';

// One followed publisher's notifications as a bell menu (design 23, option 2): each choice with
// what it means. Unfollowing isn't in it: notifications and following are separate.
import { BellIcon, BellOffIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

export type NotifyChoice = 'both' | 'digest' | 'browser' | 'off';

export const notifyInfo: Record<NotifyChoice, { label: string; says: string }> = {
	both: { label: 'Email and browser', says: 'By email, and a browser notification' },
	digest: { label: 'Email only', says: 'As often as your notification settings say' },
	browser: { label: 'Browser only', says: 'A browser notification when it arrives' },
	off: { label: 'Off', says: 'Only in your inbox' }
};

const choices: NotifyChoice[] = ['both', 'digest', 'browser', 'off'];

export function NotifyMenu({
	name,
	choice,
	onChoose,
	disabled = false
}: {
	name: string;
	choice: NotifyChoice;
	onChoose: (choice: NotifyChoice) => void;
	disabled?: boolean;
}) {
	const Icon = choice === 'off' ? BellOffIcon : BellIcon;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				disabled={disabled}
				render={
					<Button
						size="icon-sm"
						variant={choice === 'off' ? 'ghost' : 'secondary'}
						aria-label={`Notifications from ${name}: ${notifyInfo[choice].label}`}
					/>
				}
			>
				<Icon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-72">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Notifications from {name}</DropdownMenuLabel>
					<DropdownMenuRadioGroup
						value={choice}
						onValueChange={(value) => onChoose(value as NotifyChoice)}
					>
						{choices.map((c) => (
							<DropdownMenuRadioItem key={c} value={c} closeOnClick className="items-start">
								<span className="grid gap-0.5">
									<span className="font-medium">{notifyInfo[c].label}</span>
									<span className="text-xs text-muted-foreground">{notifyInfo[c].says}</span>
								</span>
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

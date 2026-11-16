'use client';

// One publisher's notifications as a menu: each choice says what it means (Slack's channel menu,
// Digg's per-community None / In app / Push). Unfollow isn't in it: notifications and following
// are separate.
import { BellIcon, BellOffIcon, ChevronDownIcon } from 'lucide-react';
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
import { modeInfo, modes, type Mode } from './notify';

export function ModeMenu({
	name,
	mode,
	onMode,
	compact = false
}: {
	name: string;
	mode: Mode;
	onMode: (mode: Mode) => void;
	/** A bell alone, for a row that already has its own actions. */
	compact?: boolean;
}) {
	const Icon = mode === 'off' ? BellOffIcon : BellIcon;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					compact ? (
						<Button
							size="icon-sm"
							variant={mode === 'off' ? 'ghost' : 'secondary'}
							aria-label={`Notifications from ${name}: ${modeInfo[mode].label}`}
						/>
					) : (
						<Button size="sm" variant="outline" />
					)
				}
			>
				<Icon />
				{compact ? null : (
					<>
						<span className="sr-only">Notifications from {name}: </span>
						{modeInfo[mode].label}
						<ChevronDownIcon />
					</>
				)}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-72">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Notifications from {name}</DropdownMenuLabel>
					<DropdownMenuRadioGroup value={mode} onValueChange={(value) => onMode(value as Mode)}>
						{modes.map((m) => (
							<DropdownMenuRadioItem key={m} value={m} closeOnClick className="items-start">
								<span className="grid gap-0.5">
									<span className="font-medium">{modeInfo[m].label}</span>
									<span className="text-xs text-muted-foreground">{modeInfo[m].says}</span>
								</span>
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

'use client';

// Who can see a promotion (design 12, option 1's studio): two radio choices in the publish
// panel, a badge on each promotions row, and a confirmation before making one public from the
// list. Visibility is a setting, not content: changing it makes no revision.
import type { Infer } from 'convex/values';
import { GlobeIcon, UsersIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import type { promotionVisibility } from '@/convex/schema';
import { cn } from '@/lib/utils';

export type Visibility = Infer<typeof promotionVisibility>;

export const visibilityInfo = {
	subscribers: {
		label: 'Subscribers only',
		hint: 'Only your followers get it, in their inbox.',
		icon: UsersIcon
	},
	public: {
		label: 'Public',
		hint: 'Followers get it, and anyone can read it on your brand page.',
		icon: GlobeIcon
	}
} satisfies Record<Visibility, { label: string; hint: string; icon: typeof GlobeIcon }>;

const choices: Visibility[] = ['subscribers', 'public'];

/** Who can see it: an icon and a word, never colour alone. */
export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
	const info = visibilityInfo[visibility];
	return (
		<Badge variant="outline" className="gap-1">
			<info.icon />
			{info.label}
		</Badge>
	);
}

/** "Who can see it?" as two radio choices, each saying who it reaches. */
export function VisibilityChoice({
	value,
	onChange
}: {
	value: Visibility;
	onChange: (next: Visibility) => void;
}) {
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 text-sm font-medium">Who can see it?</legend>
			{choices.map((choice) => {
				const info = visibilityInfo[choice];
				return (
					<label
						key={choice}
						className={cn(
							'grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
							value === choice && 'border-primary bg-accent/50'
						)}
					>
						<input
							type="radio"
							name="publish-visibility"
							className="sr-only"
							value={choice}
							checked={value === choice}
							onChange={() => onChange(choice)}
						/>
						<info.icon className="row-span-2 mt-0.5 size-4 text-muted-foreground" />
						<span className="font-medium">{info.label}</span>
						<span className="text-muted-foreground">{info.hint}</span>
					</label>
				);
			})}
		</fieldset>
	);
}

/** Asks before a promotion from the list becomes readable by anyone. */
export function MakePublicDialog({
	title,
	pending,
	failed,
	onConfirm,
	onClose
}: {
	title: string;
	pending: boolean;
	/** The last try was refused. */
	failed: boolean;
	onConfirm: () => void;
	onClose: () => void;
}) {
	return (
		<Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Make “{title}” public?</DialogTitle>
					<DialogDescription>
						Anyone can read it on your brand page, signed in or not, and share its link. You can
						make it subscribers only again at any time.
					</DialogDescription>
				</DialogHeader>
				{failed ? (
					<p role="alert" className="text-sm text-destructive">
						Couldn’t make it public. Try again.
					</p>
				) : null}
				<DialogFooter>
					<Button variant="outline" disabled={pending} onClick={onClose}>
						Cancel
					</Button>
					<Button disabled={pending} onClick={onConfirm}>
						<GlobeIcon />
						{pending ? 'Making public…' : 'Make public'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

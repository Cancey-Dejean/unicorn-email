'use client';

// 20 Follow links · Option 3: Button builder
//
// A Grow page in the studio: choose the follow button's look and words on the left, see it on a
// sample of your own website on the right, and copy its code. The link sits above, for
// everywhere a button doesn't fit. Both open the follow page (option 2's).
//
// Mobbin references (researched through the Mobbin MCP):
// - Chatbase — https://mobbin.com/screens/d552c617-816a-42c2-a930-050e35338e7a
//   Taken: settings on the left, the widget live on the right, the code with Copy below them.
// - ElevenLabs — https://mobbin.com/screens/3233daf0-a4c9-435e-b09a-81489a89cc94
//   Taken: a few named variants as a segmented choice, rather than free styling.
// - Zendesk — https://mobbin.com/screens/038781ef-06f0-4264-bf53-d8da31d56379
//   Taken: the preview framed as the customer's own page.
import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { cn } from '@/lib/utils';
import { Controls, type View } from './parts/controls';
import { CopyField } from './parts/copy-field';
import { FollowPage, type Visitor } from './parts/follow-page';
import {
	buttonClasses,
	buttonCode,
	buttonLabels,
	followLink,
	publisher,
	type ButtonLabel,
	type ButtonStyle
} from './parts/share';

export default function ButtonBuilder() {
	const [view, setView] = useState<View>('publisher');
	const [visitor, setVisitor] = useState<Visitor>('new');
	const [style, setStyle] = useState<ButtonStyle>('dark');
	const [label, setLabel] = useState<ButtonLabel>('follow');
	const controls = (
		<Controls view={view} onView={setView} visitor={visitor} onVisitor={setVisitor} />
	);

	if (view === 'visitor') {
		return (
			<>
				{controls}
				<FollowPage key={visitor} visitor={visitor} />
			</>
		);
	}

	return (
		<StudioShell title="Grow">
			{controls}
			<div className="mx-auto grid max-w-5xl gap-6 p-4 md:p-6">
				<section className="grid gap-1.5">
					<h2 className="font-medium">Your follow link</h2>
					<p className="text-sm text-muted-foreground">
						For your newsletter, social bio or receipts: it opens a page to follow {publisher.name}.
					</p>
					<CopyField value={followLink} label="link" />
				</section>
				<section
					aria-labelledby="button"
					className="grid gap-4 rounded-lg border p-4 lg:grid-cols-[18rem_1fr]"
				>
					<div className="grid content-start gap-4">
						<h2 id="button" className="font-medium">
							Follow button for your website
						</h2>
						<div className="grid gap-1.5">
							<Label>Look</Label>
							<ToggleGroup
								variant="outline"
								size="sm"
								value={[style]}
								onValueChange={(value) => value[0] && setStyle(value[0] as ButtonStyle)}
								aria-label="Look"
							>
								<ToggleGroupItem value="dark">Dark</ToggleGroupItem>
								<ToggleGroupItem value="light">Light</ToggleGroupItem>
								<ToggleGroupItem value="outline">Outline</ToggleGroupItem>
							</ToggleGroup>
						</div>
						<div className="grid gap-1.5">
							<Label>Words</Label>
							<ToggleGroup
								variant="outline"
								size="sm"
								value={[label]}
								onValueChange={(value) => value[0] && setLabel(value[0] as ButtonLabel)}
								aria-label="Words"
								className="flex-wrap"
							>
								<ToggleGroupItem value="follow">{buttonLabels.follow}</ToggleGroupItem>
								<ToggleGroupItem value="followOn">{buttonLabels.followOn}</ToggleGroupItem>
							</ToggleGroup>
						</div>
					</div>
					<div className="grid gap-3">
						<div className="overflow-hidden rounded-lg border">
							<div className="flex items-center gap-1.5 border-b bg-muted px-3 py-2">
								<span className="size-2 rounded-full bg-muted-foreground/40" />
								<span className="size-2 rounded-full bg-muted-foreground/40" />
								<span className="size-2 rounded-full bg-muted-foreground/40" />
								<span className="ms-2 truncate text-xs text-muted-foreground">alderandoak.com</span>
							</div>
							<div className="grid gap-3 bg-[#f6f1ea] p-6 text-neutral-900">
								<p className="font-serif text-lg">Alder &amp; Oak</p>
								<p className="text-sm text-neutral-600">
									Solid wood furniture, made to order. Hear about new pieces first:
								</p>
								<span
									className={cn(
										'justify-self-start rounded-lg px-4 py-2.5 text-sm font-medium',
										buttonClasses[style]
									)}
								>
									{buttonLabels[label]}
								</span>
							</div>
						</div>
						<CopyField value={buttonCode(style, label)} label="button code" block />
						<p className="text-xs text-muted-foreground">
							A plain link styled as a button: no script of ours runs on your site, and it opens the
							follow page.
						</p>
					</div>
				</section>
			</div>
		</StudioShell>
	);
}

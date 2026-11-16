'use client';

// 20 Follow links · Option 2: A follow page
//
// The shared link opens a page of its own whose only job is following: who the brand is, one
// button, and a glimpse of what they send. In the studio, a "Get followers" card on the
// dashboard holds the link and the button's code.
//
// Mobbin references (researched through the Mobbin MCP):
// - beehiiv — https://mobbin.com/screens/5ae7e5d6-1a93-4ce9-a056-6b490fdc4cd9
//   Taken: a subscribe page with nothing but the name and one action.
// - Hashnode — https://mobbin.com/screens/c3c82dc3-8d17-48d3-a891-075c556f9c4a
//   Taken: a line on what you'll get, then recent posts below the action.
// - The New York Times — https://mobbin.com/screens/b7b695c1-8bc7-46a5-a96b-6fe0f383266d
//   Taken: how often it arrives, said beside the sign-up button.
import { ExternalLinkIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls, type View } from './parts/controls';
import { CopyField } from './parts/copy-field';
import { FollowPage, type Visitor } from './parts/follow-page';
import { buttonCode, followLink, publisher } from './parts/share';

export default function AFollowPage() {
	const [view, setView] = useState<View>('publisher');
	const [visitor, setVisitor] = useState<Visitor>('new');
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
		<StudioShell title="Dashboard">
			{controls}
			<div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6">
				<section className="grid gap-4 rounded-lg border p-4">
					<div className="flex items-start gap-3">
						<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
							<UsersIcon className="size-4" />
						</span>
						<div className="min-w-0 flex-1">
							<h2 className="font-medium">Get followers</h2>
							<p className="text-sm text-muted-foreground">
								Share your follow link wherever your customers are: your newsletter, social bio,
								receipts. It opens a page that does one thing: follow {publisher.name}.
							</p>
						</div>
						<Button size="sm" variant="ghost" onClick={() => setView('visitor')}>
							<ExternalLinkIcon />
							See the page
						</Button>
					</div>
					<div className="grid gap-1.5">
						<p className="text-xs font-medium text-muted-foreground">Your follow link</p>
						<CopyField value={followLink} label="link" />
					</div>
					<details className="text-sm">
						<summary className="cursor-pointer font-medium">
							A follow button for your website
						</summary>
						<div className="mt-2 grid gap-2">
							<CopyField value={buttonCode()} label="button code" block />
							<p className="text-xs text-muted-foreground">
								A plain link styled as a button. No script of ours runs on your site.
							</p>
						</div>
					</details>
				</section>
				<p className="text-sm text-muted-foreground">The rest of your dashboard, as today.</p>
			</div>
		</StudioShell>
	);
}

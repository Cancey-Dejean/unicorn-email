'use client';

// Get followers (issue 68, design 20 option 2): the publisher's follow link with Copy, a way to
// see the page, and the follow button's code for their website. Only an approved publisher has
// a follow page.
import { CheckIcon, CopyIcon, ExternalLinkIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { followButtonCode, followPath } from '@/lib/follow-links';
import { cn } from '@/lib/utils';

/** This site's address, known only in the browser. */
const useOrigin = () =>
	useSyncExternalStore(
		() => () => {},
		() => window.location.origin,
		() => ''
	);

function CopyField({
	value,
	label,
	block = false
}: {
	value: string;
	label: string;
	block?: boolean;
}) {
	const [copied, setCopied] = useState(false);
	return (
		<div
			className={cn(
				'flex gap-2 rounded-md border bg-muted/50 ps-3 pe-1',
				block ? 'items-start py-2' : 'items-center py-1'
			)}
		>
			<code
				className={cn(
					'min-w-0 flex-1 font-mono text-xs',
					block ? 'break-all whitespace-pre-wrap' : 'truncate'
				)}
			>
				{value}
			</code>
			<Button
				size="sm"
				variant="ghost"
				aria-label={copied ? `${label} copied` : `Copy ${label}`}
				onClick={() => {
					void navigator.clipboard?.writeText(value).then(() => setCopied(true));
				}}
			>
				{copied ? <CheckIcon /> : <CopyIcon />}
				{copied ? 'Copied' : 'Copy'}
			</Button>
		</div>
	);
}

export function GetFollowers({ name, slug }: { name: string; slug: string }) {
	const origin = useOrigin();
	const path = followPath(slug);
	const link = `${origin}${path}`;
	return (
		<section aria-labelledby="get-followers" className="mb-6 grid gap-4 rounded-lg border p-4">
			<div className="flex flex-wrap items-start gap-3">
				<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
					<UsersIcon className="size-4" />
				</span>
				<div className="min-w-0 flex-1">
					<h2 id="get-followers" className="font-medium">
						Get followers
					</h2>
					<p className="text-sm text-muted-foreground">
						Share your follow link wherever your customers are: your newsletter, social bio,
						receipts. It opens a page that does one thing: follow {name}.
					</p>
				</div>
				<Button size="sm" variant="ghost" nativeButton={false} render={<Link href={path} />}>
					<ExternalLinkIcon />
					See the page
				</Button>
			</div>
			<div className="grid gap-1.5">
				<p className="text-xs font-medium text-muted-foreground">Your follow link</p>
				<CopyField value={link} label="follow link" />
			</div>
			<details className="text-sm">
				<summary className="cursor-pointer font-medium">A follow button for your website</summary>
				<div className="mt-2 grid gap-2">
					<CopyField value={followButtonCode(link, name)} label="button code" block />
					<p className="text-xs text-muted-foreground">
						A plain link styled as a button. No script of ours runs on your site.
					</p>
				</div>
			</details>
		</section>
	);
}

'use client';

// One public email in the brand page's reading pane: its title and date, Copy link, and the
// promotion itself in PromotionView, exactly as followers see it in their inbox.
import { CheckIcon, LinkIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionView } from '@/components/promotion-view';
import { Button } from '@/components/ui/button';
import { emailPath, formatSent } from '@/lib/brands';

export function PublicEmail({
	brand,
	email,
	html,
	css,
	src,
	interactive
}: {
	brand: { name: string; slug: string };
	email: { _id: string; title: string; publishedAt: number };
	html: string;
	css: string;
	/** A signed content-origin link (issue 62), or null to render in place. */
	src: string | null;
	/** A signed link to its interactive version (issue 76), or null to show the static one. */
	interactive: { url: string } | null;
}) {
	return (
		<article className="flex min-h-0 flex-1 flex-col" aria-label={email.title}>
			<header className="flex flex-wrap items-start gap-3 border-b px-5 py-4">
				<div className="min-w-0 flex-1">
					<h2 className="text-lg font-semibold">{email.title}</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						<time dateTime={new Date(email.publishedAt).toISOString()}>
							{formatSent(email.publishedAt)}
						</time>
					</p>
				</div>
				<CopyLinkButton path={emailPath(brand.slug, email._id)} />
			</header>
			<div className="min-h-0 flex-1 bg-muted p-4">
				<div className="h-full overflow-hidden rounded-lg border shadow-xs">
					{/* No engagement is counted here: it is counted per delivery, and this is no one's. */}
					<PromotionView
						key={email._id}
						promotion={{ html, css }}
						frame={{ src }}
						interactive={interactive}
						title={`Email from ${brand.name}: ${email.title}`}
					/>
				</div>
			</div>
		</article>
	);
}

function CopyLinkButton({ path }: { path: string }) {
	const [copied, setCopied] = useState(false);
	return (
		<>
			<span className="sr-only" aria-live="polite">
				{copied ? 'Link copied' : ''}
			</span>
			<Button
				variant="outline"
				size="sm"
				onClick={async () => {
					await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
					setCopied(true);
					setTimeout(() => setCopied(false), 2000);
				}}
			>
				{copied ? <CheckIcon /> : <LinkIcon />}
				{copied ? 'Link copied' : 'Copy link'}
			</Button>
		</>
	);
}

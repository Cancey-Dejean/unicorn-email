'use client';

// Step 2's two ways to prove the website is yours (design 16): a TXT record on the domain, or a
// meta tag on its home page for publishers who can't change DNS. Each value has Copy.
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { metaTag, recordValue } from '@/convex/lib/verification';

function CopyValue({ value, label }: { value: string; label: string }) {
	const [copied, setCopied] = useState(false);
	return (
		<div className="flex items-center gap-2 rounded-md border bg-muted/50 py-1 ps-3 pe-1">
			<code className="min-w-0 flex-1 truncate font-mono text-xs">{value}</code>
			<Button
				size="icon-sm"
				variant="ghost"
				aria-label={copied ? `${label} copied` : `Copy ${label}`}
				onClick={() => {
					void navigator.clipboard?.writeText(value).then(() => setCopied(true));
				}}
			>
				{copied ? <CheckIcon /> : <CopyIcon />}
			</Button>
		</div>
	);
}

export function Proof({ domain, token }: { domain: string; token: string }) {
	return (
		<Tabs defaultValue="txt" className="gap-3">
			<TabsList>
				<TabsTrigger value="txt">DNS record</TabsTrigger>
				<TabsTrigger value="meta">Meta tag</TabsTrigger>
			</TabsList>
			<TabsContent value="txt" className="grid gap-3 text-sm">
				<p className="text-muted-foreground">
					Add this TXT record where you manage {domain}’s DNS, such as Cloudflare or your domain
					registrar.
				</p>
				<dl className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-center">
					<dt className="text-xs font-medium text-muted-foreground">Type</dt>
					<dd>TXT</dd>
					<dt className="text-xs font-medium text-muted-foreground">Name</dt>
					<dd>
						<CopyValue value="@" label="name" />
					</dd>
					<dt className="text-xs font-medium text-muted-foreground">Value</dt>
					<dd>
						<CopyValue value={recordValue(token)} label="value" />
					</dd>
				</dl>
			</TabsContent>
			<TabsContent value="meta" className="grid gap-3 text-sm">
				<p className="text-muted-foreground">
					Can’t change DNS? Put this tag in the &lt;head&gt; of https://{domain}’s home page.
				</p>
				<CopyValue value={metaTag(token)} label="meta tag" />
			</TabsContent>
		</Tabs>
	);
}

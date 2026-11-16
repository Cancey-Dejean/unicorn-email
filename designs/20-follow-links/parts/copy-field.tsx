'use client';

// A value with Copy beside it; long values wrap in a code block.
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function CopyField({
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

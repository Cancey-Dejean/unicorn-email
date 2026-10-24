'use client';

// 05 Empty, loading and error states · Option 1: Icon, one line, one action
//
// Mobbin references (researched through the Mobbin MCP):
// - Instagram — https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e
//   Taken: a centred icon, a short title, one line of help and a single button.
// - Skiff — https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4
//   Taken: errors use the same centred layout, with a primary action and a quieter second one.
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { ReaderChrome } from './parts/reader-chrome';
import { ReaderSkeleton } from './parts/reader-skeleton';
import { SkeletonTable } from './parts/skeleton-table';
import { StatePicker } from './parts/state-picker';
import { useStateKey } from './parts/use-state-key';

export default function OneLineOneAction() {
	const { key, setKey, current } = useStateKey();
	const Icon = current.icon;
	const picker = <StatePicker value={key} onChange={setKey} />;

	const message = (
		<Empty className="h-full" role={current.kind === 'error' ? 'alert' : undefined}>
			<EmptyHeader>
				<EmptyMedia variant="icon">{Icon ? <Icon /> : null}</EmptyMedia>
				<EmptyTitle>{current.title}</EmptyTitle>
				<EmptyDescription>{current.description}</EmptyDescription>
			</EmptyHeader>
			<EmptyContent>
				<Button>{current.action}</Button>
				{current.secondary ? <Button variant="link">{current.secondary}</Button> : null}
			</EmptyContent>
		</Empty>
	);

	return current.area === 'inbox' ? (
		<InboxShell actions={picker}>
			<div className="min-h-0 flex-1 overflow-y-auto">
				{current.kind === 'loading' ? <SkeletonTable /> : message}
			</div>
		</InboxShell>
	) : (
		<ReaderChrome loading={current.kind === 'loading'} controls={picker}>
			{current.kind === 'loading' ? <ReaderSkeleton /> : message}
		</ReaderChrome>
	);
}

'use client';

// The Topics page itself, apart from where its topics come from.
import type { FunctionReturnType } from 'convex/server';
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { countLabel, type TopicId } from '@/components/topics/topic-rows';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { api } from '@/convex/_generated/api';
import { maxTopicName, maxTopics, maxTopicSays } from '@/convex/lib/topics';
import { formatCount } from '@/lib/studio';

type Info = FunctionReturnType<typeof api.topics.list>;
type Topic = Info['topics'][number];
type Words = { name: string; says: string };
/** Null once done, or what to say when it was refused. */
type Outcome = Promise<string | null>;

export function TopicsEditor({
	info: { followers, chose, topics },
	onAdd,
	onEdit,
	onRemove
}: {
	info: Info;
	onAdd: (words: Words) => Outcome;
	onEdit: (topicId: TopicId, words: Words) => Outcome;
	onRemove: (topicId: TopicId) => Outcome;
}) {
	const [open, setOpen] = useState<'new' | TopicId | null>(null);
	const [removing, setRemoving] = useState<Topic | null>(null);
	const full = topics.length >= maxTopics;
	return (
		<div className="mx-auto grid max-w-3xl gap-6 p-4 md:p-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid min-w-0 flex-1 basis-80 gap-1">
					<h2 className="text-lg font-semibold">What do you write about?</h2>
					<p className="text-sm text-muted-foreground">
						Followers can ask for only some of these.{' '}
						{topics.length > 0 || chose !== null
							? `${countLabel(chose)} of ${formatCount(followers)} have; the rest get everything you send. `
							: 'Until they do, they get everything you send. '}
						Up to {maxTopics} topics.
					</p>
				</div>
				<Button size="sm" disabled={full || open === 'new'} onClick={() => setOpen('new')}>
					<PlusIcon />
					Add topic
				</Button>
			</header>
			{open === 'new' ? (
				<div className="rounded-lg border p-4">
					<TopicForm action="Add" onSave={onAdd} onClose={() => setOpen(null)} />
				</div>
			) : null}
			{topics.length > 0 ? (
				<ul className="divide-y rounded-lg border">
					{topics.map((topic) => (
						<li key={topic._id} className="p-3 text-sm">
							{open === topic._id ? (
								<TopicForm
									action="Save"
									topic={topic}
									onSave={(words) => onEdit(topic._id, words)}
									onClose={() => setOpen(null)}
								/>
							) : (
								<div className="flex items-center gap-3">
									<div className="min-w-0 flex-1 break-words">
										<p className="font-medium">{topic.name}</p>
										<p className="text-muted-foreground">{topic.says}</p>
									</div>
									<span className="shrink-0 text-end text-muted-foreground tabular-nums">
										{countLabel(topic.count)}
										<span className="block text-xs">chose it</span>
									</span>
									<Button
										size="icon-sm"
										variant="ghost"
										aria-label={`Edit ${topic.name}`}
										onClick={() => setOpen(topic._id)}
									>
										<PencilIcon />
									</Button>
									<Button
										size="icon-sm"
										variant="ghost"
										aria-label={`Remove ${topic.name}`}
										onClick={() => setRemoving(topic)}
									>
										<Trash2Icon />
									</Button>
								</div>
							)}
						</li>
					))}
				</ul>
			) : open === 'new' ? null : (
				<p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
					No topics yet. Without any, following you means getting everything.
				</p>
			)}
			<p className="text-xs text-muted-foreground">
				You see totals, never who chose what, and no exact number under ten.
			</p>
			<RemoveDialog topic={removing} onRemove={onRemove} onClose={() => setRemoving(null)} />
		</div>
	);
}

function TopicForm({
	action,
	topic,
	onSave,
	onClose
}: {
	action: 'Add' | 'Save';
	/** The topic to change; absent for a new one. */
	topic?: Topic;
	onSave: (words: Words) => Outcome;
	onClose: () => void;
}) {
	const id = useId();
	// Opened by a button, so the first field is where typing goes next.
	const first = useRef<HTMLInputElement>(null);
	useEffect(() => first.current?.focus(), []);
	const [name, setName] = useState(topic?.name ?? '');
	const [says, setSays] = useState(topic?.says ?? '');
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	return (
		<form
			aria-label={topic ? `Edit ${topic.name}` : 'New topic'}
			className="grid gap-3"
			onSubmit={async (event) => {
				event.preventDefault();
				if (busy) return;
				setBusy(true);
				const refusal =
					name.trim() && says.trim()
						? await onSave({ name, says })
						: 'Fill in both the name and what it covers.';
				setBusy(false);
				setProblem(refusal);
				if (refusal === null) onClose();
			}}
		>
			<div className="grid gap-3 sm:grid-cols-2">
				<div className="grid gap-1.5">
					<Label htmlFor={`${id}-name`}>Name</Label>
					<Input
						id={`${id}-name`}
						ref={first}
						required
						maxLength={maxTopicName}
						value={name}
						onChange={(event) => setName(event.target.value)}
					/>
				</div>
				<div className="grid gap-1.5">
					<Label htmlFor={`${id}-says`}>What it covers</Label>
					<Input
						id={`${id}-says`}
						required
						maxLength={maxTopicSays}
						value={says}
						onChange={(event) => setSays(event.target.value)}
					/>
				</div>
			</div>
			{problem ? (
				<p role="alert" className="text-sm text-destructive">
					{problem}
				</p>
			) : null}
			<div className="flex gap-2">
				<Button type="submit" size="sm" disabled={busy}>
					{action}
				</Button>
				<Button type="button" size="sm" variant="ghost" onClick={onClose}>
					Cancel
				</Button>
			</div>
		</form>
	);
}

/** Asks first: nobody can be given the topic back. */
function RemoveDialog({
	topic,
	onRemove,
	onClose
}: {
	topic: Topic | null;
	onRemove: (topicId: TopicId) => Outcome;
	onClose: () => void;
}) {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const close = () => {
		setProblem(null);
		onClose();
	};
	return (
		<Dialog open={topic !== null} onOpenChange={(open) => !open && !busy && close()}>
			<DialogContent className="sm:max-w-md">
				{topic ? (
					<>
						<DialogHeader>
							<DialogTitle>Remove {topic.name}?</DialogTitle>
							<DialogDescription>
								{countLabel(topic.count)} followers chose it. They keep any other topics they chose;
								those with none left get only what you send to everyone. Adding it again later
								doesn’t bring their choice back.
							</DialogDescription>
						</DialogHeader>
						{problem ? (
							<p role="alert" className="text-sm text-destructive">
								{problem}
							</p>
						) : null}
						<DialogFooter>
							<Button variant="outline" disabled={busy} onClick={close}>
								Cancel
							</Button>
							<Button
								variant="destructive"
								disabled={busy}
								onClick={async () => {
									setBusy(true);
									const refusal = await onRemove(topic._id);
									setBusy(false);
									setProblem(refusal);
									if (refusal === null) onClose();
								}}
							>
								Remove
							</Button>
						</DialogFooter>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

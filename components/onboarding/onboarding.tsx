'use client';

// Onboarding, from the chosen design (10, option 3): one card, the persona choice, then the
// application for someone who wants to publish. What the card shows after applying comes from
// `publishers.myApplication`, so it is the same after a reload.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { CircleCheckIcon, InboxIcon, SendIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/convex/_generated/api';
import {
	maxPublisherDescriptionLength,
	maxPublisherNameLength,
	maxPublisherWebsiteLength,
	publisherCadences,
	publisherCategories
} from '@/convex/lib/publisherApplication';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { cn } from '@/lib/utils';

const personas = [
	{
		value: 'subscriber',
		title: 'Read promotions',
		description: 'Follow publishers you like and read what they send in one inbox.',
		icon: InboxIcon
	},
	{
		value: 'publisher',
		title: 'Publish promotions',
		description: 'Design promotions and send them to people who follow you. Needs approval first.',
		icon: SendIcon
	}
] as const;

type Persona = (typeof personas)[number]['value'];

/** Marks a step's heading as where focus goes when the step changes. */
const stepHeading = { 'data-step-heading': '', tabIndex: -1 } as const;

export function Onboarding({ start }: { start: 'persona' | 'apply' }) {
	const router = useRouter();
	const application = useQuery(api.publishers.myApplication);
	const [stage, setStage] = useState(start);
	const [persona, setPersona] = useState<Persona | null>(null);
	const member = application?.state === 'member';
	const waiting = application?.state === 'waiting' ? application.name : null;
	const showing = waiting !== null ? 'sent' : stage;

	// Someone already part of a publisher has nothing to apply for.
	useEffect(() => {
		if (member) router.replace('/');
	}, [member, router]);

	// Focus goes to the new step's heading, for keyboard and screen reader users (#100).
	const cardRef = useRef<HTMLDivElement>(null);
	const previous = useRef(showing);
	useEffect(() => {
		if (previous.current === showing) return;
		previous.current = showing;
		cardRef.current?.querySelector<HTMLElement>('[data-step-heading]')?.focus();
	}, [showing]);

	if (application === undefined || member) return null;

	return (
		<Card ref={cardRef} className="w-full max-w-lg">
			<CardHeader>
				{showing !== 'sent' ? (
					<>
						{start === 'persona' ? (
							<div className="flex items-center gap-2 pb-2 text-xs text-muted-foreground">
								<span aria-hidden="true" className="h-1 w-8 rounded-full bg-primary" />
								<span
									aria-hidden="true"
									className={cn(
										'h-1 w-8 rounded-full',
										showing === 'apply' ? 'bg-primary' : 'bg-border'
									)}
								/>
								Step {showing === 'apply' ? 2 : 1} of 2
							</div>
						) : null}
						{/* CardTitle is a <div>; the step title is the page's heading, so it is an <h1> with
						    CardTitle's look. */}
						<h1
							{...stepHeading}
							data-slot="card-title"
							className="font-heading text-xl leading-normal font-medium outline-none"
						>
							{showing === 'persona' ? 'How will you use Unicorn Email?' : 'Apply to publish'}
						</h1>
						<CardDescription>
							{showing === 'persona'
								? 'Pick one to start with.'
								: 'We review every publisher before they can send.'}
						</CardDescription>
					</>
				) : null}
			</CardHeader>
			<CardContent className="grid gap-6">
				{showing === 'persona' ? (
					<>
						<fieldset
							aria-label="How you will use Unicorn Email"
							className="grid min-w-0 gap-3 sm:grid-cols-2"
						>
							{personas.map(({ value, title, description, icon: Icon }) => (
								<button
									key={value}
									type="button"
									aria-pressed={persona === value}
									className="flex gap-3 rounded-xl border p-4 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary sm:flex-col sm:p-5"
									onClick={() => setPersona(value)}
								>
									<Icon className="mt-0.5 size-5 shrink-0" />
									<span className="grid gap-1">
										<span className="font-medium">{title}</span>
										<span className="text-sm text-muted-foreground">{description}</span>
									</span>
								</button>
							))}
						</fieldset>
						<div className="grid gap-2">
							<Button
								disabled={!persona}
								onClick={() =>
									persona === 'publisher' ? setStage('apply') : router.push('/inbox')
								}
							>
								{persona === 'subscriber' ? 'Go to my inbox' : 'Continue'}
							</Button>
							<p className="text-center text-xs text-muted-foreground">
								Publishers get an inbox too, and you can apply to publish later.
							</p>
						</div>
					</>
				) : showing === 'apply' ? (
					<ApplicationForm
						onBack={() => (start === 'persona' ? setStage('persona') : router.push('/account'))}
					/>
				) : (
					<div className="grid gap-4">
						<CircleCheckIcon
							aria-hidden="true"
							className="size-8 text-emerald-700 dark:text-emerald-400"
						/>
						<div className="grid gap-1">
							<h1 {...stepHeading} className="text-xl font-semibold outline-none">
								Application sent
							</h1>
							<p className="text-muted-foreground">
								We review {waiting} and tell you here. Until then your inbox is ready to use.
							</p>
						</div>
						<Button
							className="justify-self-start"
							nativeButton={false}
							render={<Link href="/inbox" />}
						>
							Go to my inbox
						</Button>
					</div>
				)}
			</CardContent>
		</Card>
	);
}

/** Why the application wasn't taken, in words for the person filling it in. */
function refusalOf(error: unknown) {
	const limited = rateLimitRefusal(error);
	if (limited) return limited;
	if (error instanceof ConvexError && error.data.field === 'website') {
		return 'Use a complete https:// address for the website.';
	}
	return 'That didn’t go through. Try again.';
}

function ApplicationForm({ onBack }: { onBack: () => void }) {
	const apply = useMutation(api.publishers.apply);
	const [name, setName] = useState('');
	const [category, setCategory] = useState('');
	const [cadence, setCadence] = useState('');
	const [website, setWebsite] = useState('');
	const [description, setDescription] = useState('');
	const [busy, setBusy] = useState(false);
	const [failure, setFailure] = useState<string | null>(null);
	const ready = name.trim() !== '' && category !== '' && description.trim() !== '';

	return (
		<form
			className="grid gap-5"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!ready) return;
				setBusy(true);
				setFailure(null);
				try {
					// Once it's taken, `myApplication` moves the card on to Application sent.
					await apply({ name, category, description, cadence, website });
				} catch (error) {
					console.error('Could not send the application', error);
					setFailure(refusalOf(error));
					setBusy(false);
				}
			}}
		>
			<div className="grid gap-2">
				<Label htmlFor="publisher-name">Publisher name</Label>
				<Input
					id="publisher-name"
					value={name}
					onChange={(event) => setName(event.target.value)}
					required
					maxLength={maxPublisherNameLength}
					placeholder="Alder & Oak"
				/>
				<p className="text-xs text-muted-foreground">Shown on every promotion you send.</p>
			</div>
			<div className="grid gap-5 sm:grid-cols-2">
				<div className="grid gap-2">
					<Label htmlFor="category">Category</Label>
					<Select
						value={category || null}
						onValueChange={(value) => typeof value === 'string' && setCategory(value)}
					>
						<SelectTrigger id="category" className="w-full">
							{category || 'Choose one'}
						</SelectTrigger>
						<SelectContent>
							{publisherCategories.map((option) => (
								<SelectItem key={option} value={option}>
									{option}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="grid gap-2">
					<Label htmlFor="cadence">How often (optional)</Label>
					<Select
						value={cadence || null}
						onValueChange={(value) => typeof value === 'string' && setCadence(value)}
					>
						<SelectTrigger id="cadence" className="w-full">
							{cadence || 'Choose one'}
						</SelectTrigger>
						<SelectContent>
							{publisherCadences.map((option) => (
								<SelectItem key={option} value={option}>
									{option}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="website">Website (optional)</Label>
				<Input
					id="website"
					type="url"
					value={website}
					onChange={(event) => setWebsite(event.target.value)}
					maxLength={maxPublisherWebsiteLength}
					placeholder="https://"
				/>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="about">What will you publish?</Label>
				<Textarea
					id="about"
					value={description}
					onChange={(event) => setDescription(event.target.value)}
					rows={3}
					required
					maxLength={maxPublisherDescriptionLength}
				/>
			</div>
			{failure ? (
				<p role="alert" className="text-sm text-destructive">
					{failure}
				</p>
			) : null}
			<div className="flex items-center justify-between gap-3">
				<Button type="button" variant="ghost" onClick={onBack}>
					Back
				</Button>
				<Button type="submit" disabled={!ready || busy}>
					Send application
				</Button>
			</div>
		</form>
	);
}

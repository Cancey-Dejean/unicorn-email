'use client';

// A placed component's props as a form. In the app the form is built from the component's
// schema in the registry (`lib/interactive/registry.ts`), so every field has its limit and a new
// component needs no new form; here the three schemas are written out.
import { BoldIcon, ItalicIcon, LinkIcon, ListIcon, PlusIcon, XIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import type { AccordionProps, CarouselProps, CountdownProps, Problem, Studio } from './state';

export function PropsForm({ studio, index }: { studio: Studio; index: number }) {
	const item = studio.placed[index];
	if (!item) return null;
	const problems = studio.problems.filter((p) => p.component === index && p.field);
	const problemFor = (field: string) => problems.find((p) => p.field === field);
	if (item.name === 'countdown')
		return (
			<CountdownForm
				props={item.props}
				onChange={(props) => studio.update(index, props)}
				problemFor={problemFor}
			/>
		);
	if (item.name === 'accordion')
		return (
			<AccordionForm
				props={item.props}
				onChange={(props) => studio.update(index, props)}
				problemFor={problemFor}
			/>
		);
	return <CarouselForm props={item.props} onChange={(props) => studio.update(index, props)} />;
}

type ProblemFor = (field: string) => Problem | undefined;

function Field({
	label,
	hint,
	problem,
	children,
	id
}: {
	label: string;
	hint?: string;
	problem?: Problem;
	children: ReactNode;
	id: string;
}) {
	return (
		<div className="grid gap-1.5">
			<Label htmlFor={id} className="text-xs">
				{label}
			</Label>
			{children}
			{problem ? (
				<p id={`${id}-problem`} className="text-xs text-destructive">
					{problem.detail}
				</p>
			) : hint ? (
				<p className="text-xs text-muted-foreground">{hint}</p>
			) : null}
		</div>
	);
}

function CountdownForm({
	props,
	onChange,
	problemFor
}: {
	props: CountdownProps;
	onChange: (props: CountdownProps) => void;
	problemFor: ProblemFor;
}) {
	const id = useId();
	const ended = problemFor('endsAt');
	return (
		<div className="grid gap-4">
			<Field
				id={`${id}-ends`}
				label="Ends at"
				hint="Your time zone, New York (UTC−05:00). Readers see the time left, wherever they are."
				problem={ended}
			>
				<Input
					id={`${id}-ends`}
					type="datetime-local"
					value={props.endsAt}
					aria-invalid={ended ? true : undefined}
					onChange={(e) => onChange({ ...props, endsAt: e.target.value })}
				/>
			</Field>
			<Field id={`${id}-label`} label="Label" hint="Above the tiles, and what screen readers hear.">
				<Input
					id={`${id}-label`}
					maxLength={60}
					value={props.label}
					onChange={(e) => onChange({ ...props, label: e.target.value })}
				/>
			</Field>
			<Field id={`${id}-ended`} label="When it ends" hint="Shown in place of the tiles.">
				<Input
					id={`${id}-ended`}
					maxLength={120}
					value={props.endedText}
					onChange={(e) => onChange({ ...props, endedText: e.target.value })}
				/>
			</Field>
			<div className="grid gap-1.5">
				<span className="text-xs font-medium">Show</span>
				<ToggleGroup
					variant="outline"
					size="sm"
					value={[props.units]}
					onValueChange={(next) =>
						(next[0] === 'seconds' || next[0] === 'minutes') &&
						onChange({ ...props, units: next[0] })
					}
					aria-label="Smallest unit"
				>
					<ToggleGroupItem value="seconds">Down to seconds</ToggleGroupItem>
					<ToggleGroupItem value="minutes">Down to minutes</ToggleGroupItem>
				</ToggleGroup>
			</div>
		</div>
	);
}

function AccordionForm({
	props,
	onChange,
	problemFor
}: {
	props: AccordionProps;
	onChange: (props: AccordionProps) => void;
	problemFor: ProblemFor;
}) {
	const id = useId();
	const setItem = (i: number, change: Partial<AccordionProps['items'][number]>) =>
		onChange({
			...props,
			items: props.items.map((item, n) => (n === i ? { ...item, ...change } : item))
		});
	return (
		<div className="grid gap-4">
			<Field
				id={`${id}-label`}
				label="Label (optional)"
				hint="A heading above the questions, and the name screen readers hear."
			>
				<Input
					id={`${id}-label`}
					maxLength={60}
					value={props.label}
					onChange={(e) => onChange({ ...props, label: e.target.value })}
				/>
			</Field>
			<fieldset className="grid gap-3">
				<legend className="mb-1.5 flex w-full items-center text-xs font-medium">
					Questions
					<span className="ms-auto font-normal text-muted-foreground tabular-nums">
						{props.items.length} of 2 to 12
					</span>
				</legend>
				{props.items.map((item, i) => {
					const problem = problemFor(`items.${i}.title`);
					return (
						<div
							key={i}
							className={cn(
								'grid gap-2 rounded-lg border bg-background p-2.5',
								problem && 'border-destructive'
							)}
						>
							<div className="flex items-center gap-1">
								<Label htmlFor={`${id}-q${i}`} className="text-xs text-muted-foreground">
									Question {i + 1}
								</Label>
								<Button
									variant="ghost"
									size="icon-xs"
									className="ms-auto"
									aria-label={`Remove question ${i + 1}`}
									disabled={props.items.length <= 2}
									onClick={() =>
										onChange({ ...props, items: props.items.filter((_, n) => n !== i) })
									}
								>
									<XIcon />
								</Button>
							</div>
							<Input
								id={`${id}-q${i}`}
								maxLength={100}
								value={item.title}
								placeholder="The question"
								aria-invalid={problem ? true : undefined}
								aria-describedby={problem ? `${id}-q${i}-problem` : undefined}
								onChange={(e) => setItem(i, { title: e.target.value })}
							/>
							{problem ? (
								<p id={`${id}-q${i}-problem`} className="text-xs text-destructive">
									{problem.detail}
								</p>
							) : null}
							<div className="overflow-hidden rounded-md border">
								<div
									role="toolbar"
									aria-label={`Format answer ${i + 1}`}
									className="flex gap-0.5 border-b bg-muted/50 p-0.5"
								>
									{[
										[BoldIcon, 'Bold'],
										[ItalicIcon, 'Italic'],
										[ListIcon, 'List'],
										[LinkIcon, 'Link']
									].map(([Icon, name]) => {
										const I = Icon as typeof BoldIcon;
										return (
											<Button
												key={name as string}
												variant="ghost"
												size="icon-xs"
												aria-label={name as string}
											>
												<I />
											</Button>
										);
									})}
								</div>
								<Textarea
									aria-label={`Answer ${i + 1}`}
									maxLength={2000}
									value={item.body}
									className="min-h-16 resize-y rounded-none border-0 text-sm shadow-none focus-visible:ring-0"
									onChange={(e) => setItem(i, { body: e.target.value })}
								/>
							</div>
						</div>
					);
				})}
				<Button
					variant="outline"
					size="sm"
					disabled={props.items.length >= 12}
					onClick={() => onChange({ ...props, items: [...props.items, { title: '', body: '' }] })}
				>
					<PlusIcon />
					Add a question
				</Button>
			</fieldset>
			<SwitchRow
				label="Start with the first answer open"
				checked={props.openFirst}
				onChange={(openFirst) => onChange({ ...props, openFirst })}
			/>
			<SwitchRow
				label="Let several answers be open at once"
				checked={props.allowMultiple}
				onChange={(allowMultiple) => onChange({ ...props, allowMultiple })}
			/>
		</div>
	);
}

function CarouselForm({
	props,
	onChange
}: {
	props: CarouselProps;
	onChange: (props: CarouselProps) => void;
}) {
	const id = useId();
	return (
		<div className="grid gap-4">
			<Field id={`${id}-label`} label="Label" hint="Above the cards, and what screen readers hear.">
				<Input
					id={`${id}-label`}
					maxLength={60}
					value={props.label}
					onChange={(e) => onChange({ ...props, label: e.target.value })}
				/>
			</Field>
			<p className="text-xs text-muted-foreground">
				{props.slides.length} cards, 2 to 10. Each has an image from your assets, its alt text, a
				title, and an optional caption and link.
			</p>
		</div>
	);
}

function SwitchRow({
	label,
	checked,
	onChange
}: {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	const id = useId();
	return (
		<div className="flex items-center justify-between gap-3">
			<Label htmlFor={id} className="text-xs font-normal">
				{label}
			</Label>
			<Switch id={id} checked={checked} onCheckedChange={onChange} />
		</div>
	);
}

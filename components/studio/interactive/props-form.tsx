'use client';

// A placed component's props as a form (issue 77, design 29), built from its schema in the
// registry, so every field shows its limit and a new component needs no new form. Labels and
// hints come from `studio-docs.ts`; each problem shows under its field.
import { PlusIcon, XIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ObjectSchema, PropSchema } from '@/convex/lib/interactive/props';
import { isDateTime } from '@/convex/lib/interactive/props';
import { studioDocs, withOffset } from '@/lib/interactive/studio-docs';
import { fieldLabel, type StudioProblem } from '@/lib/interactive/studio';
import { cn } from '@/lib/utils';

type Value = unknown;
type Fields = Record<string, Value>;

/** What a new value of `schema` starts as: empty text, the first choice, the fewest items. */
export function emptyValue(schema: PropSchema): Value {
	switch (schema.type) {
		case 'text':
		case 'richText':
		case 'link':
		case 'image':
			return '';
		case 'number':
			return schema.min;
		case 'boolean':
			return false;
		case 'enum':
			return schema.values[0];
		case 'datetime':
			return withOffset(new Date());
		case 'list':
			return Array.from({ length: schema.minItems ?? 0 }, () => emptyValue(schema.items));
		case 'object': {
			const optional = new Set(schema.optional);
			return Object.fromEntries(
				Object.entries(schema.fields)
					.filter(([key]) => !optional.has(key))
					.map(([key, field]) => [key, emptyValue(field)])
			);
		}
	}
}

/** A stored `datetime` as the browser's `datetime-local` shows it, in the designer's time zone. */
function localInput(value: Value) {
	if (!isDateTime(value)) return '';
	return withOffset(new Date(value)).slice(0, 16);
}

type Context = {
	name: string;
	problems: readonly StudioProblem[];
};

export function PropsForm({
	name,
	schema,
	value,
	problems,
	onChange
}: {
	/** The component's registry name, for its labels. */
	name: string;
	schema: ObjectSchema;
	value: Value;
	problems: readonly StudioProblem[];
	onChange: (value: Value) => void;
}) {
	const fields = isFields(value) ? value : {};
	// Problems the form has no field for, such as a field that isn't in the schema.
	const loose = problems.filter(
		(p) => !p.field || !Object.hasOwn(schema.fields, p.field.split('.')[0]!)
	);
	return (
		<div className="grid gap-4">
			{loose.length ? (
				<ul className="grid gap-1 text-xs text-destructive">
					{loose.map((p) => (
						<li key={p.id}>{p.detail}</li>
					))}
				</ul>
			) : null}
			<ObjectFields
				context={{ name, problems }}
				schema={schema}
				value={fields}
				path=""
				onChange={onChange}
			/>
		</div>
	);
}

const isFields = (value: Value): value is Fields =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

function ObjectFields({
	context,
	schema,
	value,
	path,
	onChange
}: {
	context: Context;
	schema: ObjectSchema;
	value: Fields;
	path: string;
	onChange: (value: Fields) => void;
}) {
	const optional = new Set(schema.optional);
	return Object.entries(schema.fields).map(([key, field]) => {
		const at = path ? `${path}.${key}` : key;
		const set = (next: Value) => {
			const copy = { ...value };
			if (next === undefined) delete copy[key];
			else copy[key] = next;
			onChange(copy);
		};
		return (
			<PropField
				key={key}
				context={context}
				schema={field}
				value={value[key]}
				path={at}
				optional={optional.has(key)}
				onChange={set}
			/>
		);
	});
}

/** The docs key for `path`: list item numbers dropped, so `items.2.title` is `items.title`. */
const docsKey = (path: string) =>
	path
		.split('.')
		.filter((part) => !/^\d+$/.test(part))
		.join('.');

function PropField({
	context,
	schema,
	value,
	path,
	optional,
	onChange
}: {
	context: Context;
	schema: PropSchema;
	value: Value;
	path: string;
	optional: boolean;
	onChange: (value: Value) => void;
}) {
	const id = useId();
	const docs = studioDocs[context.name]?.fields[docsKey(path)];
	// Inside a list item its fields go unnumbered ("Answer"); the item's header has the number.
	const label = /\.\d+$/.test(path)
		? fieldLabel(context.name, path)
		: (docs?.label ?? path.split('.').at(-1) ?? path);
	const problem = context.problems.find((p) => p.field === path);
	const describedBy = problem ? `${id}-problem` : docs?.hint ? `${id}-hint` : undefined;
	const invalid = problem ? true : undefined;
	const field = (control: ReactNode, limit?: string) => (
		<div className="grid gap-1.5">
			<div className="flex items-baseline gap-2">
				<Label htmlFor={id} className="text-xs">
					{label}
					{optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
				</Label>
				{limit ? (
					<span className="ms-auto text-[11px] text-muted-foreground tabular-nums">{limit}</span>
				) : null}
			</div>
			{control}
			{problem ? (
				<p id={`${id}-problem`} className="text-xs text-destructive">
					{problem.detail}
				</p>
			) : docs?.hint ? (
				<p id={`${id}-hint`} className="text-xs text-muted-foreground">
					{docs.hint}
				</p>
			) : null}
		</div>
	);
	// An optional field left empty is left out, so it never fails a minimum length.
	const text = (next: string) => onChange(next === '' && optional ? undefined : next);

	switch (schema.type) {
		case 'text':
		case 'link':
		case 'image': {
			const current = typeof value === 'string' ? value : '';
			const max = schema.type === 'text' ? schema.maxLength : undefined;
			const props = {
				id,
				value: current,
				maxLength: max,
				'aria-invalid': invalid,
				'aria-describedby': describedBy
			};
			return field(
				max && max > 120 ? (
					<Textarea {...props} onChange={(e) => text(e.target.value)} className="min-h-16" />
				) : (
					<Input
						{...props}
						type={schema.type === 'text' ? 'text' : 'url'}
						onChange={(e) => text(e.target.value)}
					/>
				),
				max ? `${current.length}/${max}` : undefined
			);
		}
		case 'richText': {
			const current = typeof value === 'string' ? value : '';
			return field(
				<Textarea
					id={id}
					value={current}
					maxLength={schema.maxLength}
					aria-invalid={invalid}
					aria-describedby={describedBy}
					onChange={(e) => text(e.target.value)}
					className="min-h-20 font-mono text-xs"
				/>,
				`${current.length}/${schema.maxLength}`
			);
		}
		case 'number':
			return field(
				<Input
					id={id}
					type="number"
					min={schema.min}
					max={schema.max}
					step={schema.integer ? 1 : 'any'}
					value={typeof value === 'number' ? value : ''}
					aria-invalid={invalid}
					aria-describedby={describedBy}
					onChange={(e) =>
						onChange(e.target.value === '' && optional ? undefined : e.target.valueAsNumber)
					}
				/>,
				`${schema.min} to ${schema.max}`
			);
		case 'datetime':
			return field(
				<Input
					id={id}
					type="datetime-local"
					value={localInput(value)}
					aria-invalid={invalid}
					aria-describedby={describedBy}
					onChange={(e) =>
						onChange(e.target.value ? withOffset(new Date(e.target.value)) : undefined)
					}
				/>
			);
		case 'boolean':
			return (
				<div className="flex items-center justify-between gap-3">
					<Label htmlFor={id} className="text-xs font-normal">
						{label}
					</Label>
					<Switch
						id={id}
						checked={value === true}
						onCheckedChange={(checked) => onChange(checked)}
					/>
				</div>
			);
		case 'enum':
			return (
				<div className="grid gap-1.5">
					<span id={id} className="text-xs font-medium">
						{label}
						{optional ? (
							<span className="font-normal text-muted-foreground"> (optional)</span>
						) : null}
					</span>
					<ToggleGroup
						variant="outline"
						size="sm"
						aria-labelledby={id}
						value={typeof value === 'string' ? [value] : []}
						onValueChange={(next) => {
							const chosen = next[0];
							if (chosen !== undefined) onChange(chosen);
							else if (optional) onChange(undefined);
						}}
						className="flex-wrap"
					>
						{schema.values.map((choice) => (
							<ToggleGroupItem key={choice} value={choice}>
								{choice}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					{problem ? <p className="text-xs text-destructive">{problem.detail}</p> : null}
				</div>
			);
		case 'list':
			return (
				<ListField
					context={context}
					schema={schema}
					value={value}
					path={path}
					label={label}
					hint={docs?.hint}
					problem={problem}
					onChange={onChange}
				/>
			);
		case 'object': {
			if (!isFields(value)) {
				return optional ? (
					<Button variant="outline" size="sm" onClick={() => onChange(emptyValue(schema))}>
						<PlusIcon />
						Add {label.toLowerCase()}
					</Button>
				) : (
					<ObjectFields
						context={context}
						schema={schema}
						value={{}}
						path={path}
						onChange={onChange}
					/>
				);
			}
			return (
				<fieldset className="grid gap-3 rounded-lg border p-2.5">
					<legend className="flex w-full items-center px-1 text-xs font-medium">
						{label}
						{optional ? (
							<Button
								variant="ghost"
								size="icon-xs"
								className="ms-auto"
								aria-label={`Remove ${label.toLowerCase()}`}
								onClick={() => onChange(undefined)}
							>
								<XIcon />
							</Button>
						) : null}
					</legend>
					{docs?.hint ? <p className="text-xs text-muted-foreground">{docs.hint}</p> : null}
					<ObjectFields
						context={context}
						schema={schema}
						value={value}
						path={path}
						onChange={onChange}
					/>
				</fieldset>
			);
		}
	}
}

function ListField({
	context,
	schema,
	value,
	path,
	label,
	hint,
	problem,
	onChange
}: {
	context: Context;
	schema: Extract<PropSchema, { type: 'list' }>;
	value: Value;
	path: string;
	label: string;
	hint?: string;
	problem?: StudioProblem;
	onChange: (value: Value) => void;
}) {
	const items = Array.isArray(value) ? (value as Value[]) : [];
	const min = schema.minItems ?? 0;
	// "Question" for one of the questions; the list's own label is plural.
	const itemLabel = (index: number) => fieldLabel(context.name, `${path}.${index}`);
	return (
		<fieldset className="grid gap-3">
			<legend className="mb-1.5 flex w-full items-center text-xs font-medium">
				{label}
				<span className="ms-auto font-normal text-muted-foreground tabular-nums">
					{items.length} of {min} to {schema.maxItems}
				</span>
			</legend>
			{problem ? (
				<p className="text-xs text-destructive">{problem.detail}</p>
			) : hint ? (
				<p className="text-xs text-muted-foreground">{hint}</p>
			) : null}
			{items.map((item, index) => {
				const at = `${path}.${index}`;
				const set = (next: Value) => onChange(items.map((old, n) => (n === index ? next : old)));
				const failing = context.problems.some(
					(p) => p.field?.startsWith(`${at}.`) || p.field === at
				);
				return (
					<div
						key={index}
						className={cn(
							'grid gap-2 rounded-lg border bg-background p-2.5',
							failing && 'border-destructive'
						)}
					>
						<div className="flex items-center gap-1">
							<span className="text-xs text-muted-foreground">{itemLabel(index)}</span>
							<Button
								variant="ghost"
								size="icon-xs"
								className="ms-auto"
								aria-label={`Remove ${itemLabel(index).toLowerCase()}`}
								disabled={items.length <= min}
								onClick={() => onChange(items.filter((_, n) => n !== index))}
							>
								<XIcon />
							</Button>
						</div>
						{schema.items.type === 'object' ? (
							<ObjectFields
								context={context}
								schema={schema.items}
								value={isFields(item) ? item : {}}
								path={at}
								onChange={set}
							/>
						) : (
							<PropField
								context={context}
								schema={schema.items}
								value={item}
								path={at}
								optional={false}
								onChange={set}
							/>
						)}
					</div>
				);
			})}
			<Button
				variant="outline"
				size="sm"
				disabled={items.length >= schema.maxItems}
				onClick={() => onChange([...items, emptyValue(schema.items)])}
			>
				<PlusIcon />
				Add {itemLabel(items.length).replace(/ \d+$/, '').toLowerCase()}
			</Button>
		</fieldset>
	);
}

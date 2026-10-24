import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export const stages = [
	{ value: 'sign-in', label: 'Sign in' },
	{ value: 'sign-up', label: 'Sign up' },
	{ value: 'persona', label: 'Persona choice' },
	{ value: 'apply', label: 'Publisher application' },
	{ value: 'submitted', label: 'Application sent' }
] as const;
export type Stage = (typeof stages)[number]['value'];
export const isStage = (value: unknown): value is Stage => stages.some((s) => s.value === value);

export const personas = [
	{
		value: 'subscriber',
		title: 'Read promotions',
		description: 'Follow publishers you like and read what they send in one inbox.'
	},
	{
		value: 'publisher',
		title: 'Publish promotions',
		description: 'Design promotions and send them to people who follow you. Needs approval first.'
	}
] as const;
export type PersonaChoice = (typeof personas)[number]['value'];

export const categories = ['Home', 'Food & drink', 'Sport', 'Books', 'Outdoors', 'Other'];
export const cadences = ['Weekly', 'A few times a month', 'Monthly', 'Occasionally'];

/** What happens after applying. Shared so every option promises the same thing. */
export const reviewSteps = [
	'You send a short application.',
	'We review it, usually within two working days.',
	'Once approved, the studio opens and you can publish.'
];

/** Local behaviour shared by the auth and onboarding designs. */
export function useAuthFlow() {
	// ?stage=<value> opens the flow at that point, so each screen can be linked to.
	const initial = useSearchParams().get('stage');
	const [stage, setStage] = useState<Stage>(isStage(initial) ? initial : 'sign-in');
	const [persona, setPersona] = useState<PersonaChoice | null>(null);

	const [name, setName] = useState('');
	const [website, setWebsite] = useState('');
	const [category, setCategory] = useState('');
	const [cadence, setCadence] = useState('');
	const [about, setAbout] = useState('');
	const canApply = name.trim() !== '' && category !== '' && about.trim() !== '';

	return {
		stage,
		setStage,
		persona,
		name,
		setName,
		website,
		setWebsite,
		category,
		setCategory,
		cadence,
		setCadence,
		about,
		setAbout,
		canApply,
		/** Onboarding steps shown as progress: the persona choice, then the application if chosen. */
		step: stage === 'persona' ? 1 : 2,

		/** Clerk has finished; a first sign-in goes on to the persona choice. */
		signedIn: () => setStage('persona'),
		choose: (choice: PersonaChoice) => setPersona(choice),
		/** Subscribers are done; publishers go on to the application. */
		continue: () => {
			if (persona === 'publisher') setStage('apply');
		},
		apply: () => {
			if (canApply) setStage('submitted');
		}
	};
}

export type AuthFlow = ReturnType<typeof useAuthFlow>;

/** Marks a step's heading as where focus goes when the step changes. */
export const stepHeading = { 'data-step-heading': '', tabIndex: -1 } as const;

/**
 * Moves keyboard focus to the new step's heading (marked with `stepHeading`) whenever the stage
 * changes, so keyboard and screen reader users land at the top of the new step (#100). Not on
 * first load.
 */
export function useStepFocus(stage: Stage) {
	const ref = useRef<HTMLDivElement>(null);
	const previous = useRef(stage);
	useEffect(() => {
		if (previous.current === stage) return;
		previous.current = stage;
		ref.current?.querySelector<HTMLElement>('[data-step-heading]')?.focus();
	}, [stage]);
	return ref;
}

import { page } from '$app/state';

export const stages = [
	{ value: 'sign-in', label: 'Sign in' },
	{ value: 'sign-up', label: 'Sign up' },
	{ value: 'persona', label: 'Persona choice' },
	{ value: 'apply', label: 'Publisher application' },
	{ value: 'submitted', label: 'Application sent' }
] as const;
export type Stage = (typeof stages)[number]['value'];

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
export class AuthFlow {
	// ?stage=<value> opens the flow at that point, so each screen can be linked to.
	stage = $state<Stage>(
		stages.find((s) => s.value === page.url.searchParams.get('stage'))?.value ?? 'sign-in'
	);
	persona = $state<PersonaChoice | null>(null);

	name = $state('');
	website = $state('');
	category = $state('');
	cadence = $state('');
	about = $state('');
	canApply = $derived(this.name.trim() !== '' && this.category !== '' && this.about.trim() !== '');

	/** Onboarding steps shown as progress: the persona choice, then the application if chosen. */
	step = $derived(this.stage === 'persona' ? 1 : 2);

	/** Clerk has finished; a first sign-in goes on to the persona choice. */
	signedIn() {
		this.stage = 'persona';
	}
	choose(persona: PersonaChoice) {
		this.persona = persona;
	}
	/** Subscribers are done; publishers go on to the application. */
	continue() {
		if (this.persona === 'publisher') this.stage = 'apply';
	}
	apply() {
		if (this.canApply) this.stage = 'submitted';
	}
}

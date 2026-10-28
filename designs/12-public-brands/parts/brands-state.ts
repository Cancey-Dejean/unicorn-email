import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { brands, followedSlugs, publicEmails, type Brand, type PublicEmail } from './brands-data';

export const screens = [
	{ value: 'directory', label: 'Brands directory' },
	{ value: 'brand', label: 'A brand’s page' },
	{ value: 'email', label: 'One email by link' },
	{ value: 'studio', label: 'Studio: visibility' }
] as const;
export type Screen = (typeof screens)[number]['value'];
const isScreen = (value: unknown): value is Screen => screens.some((s) => s.value === value);

export const viewers = [
	{ value: 'visitor', label: 'Signed out' },
	{ value: 'reader', label: 'Signed in' }
] as const;
export type Viewer = (typeof viewers)[number]['value'];
const isViewer = (value: unknown): value is Viewer => viewers.some((v) => v.value === value);

export type Visibility = 'subscribers' | 'public';

/**
 * Local behaviour shared by the public brands designs. `?screen=` opens a screen directly and
 * `?as=visitor|reader` picks who is looking, so each state can be linked to.
 */
export function useBrands() {
	const params = useSearchParams();
	const screenParam = params.get('screen');
	const viewerParam = params.get('as');
	const [screen, setScreen] = useState<Screen>(isScreen(screenParam) ? screenParam : 'directory');
	const [viewer, setViewer] = useState<Viewer>(isViewer(viewerParam) ? viewerParam : 'visitor');
	const [brandSlug, setBrandSlug] = useState(brands[0].slug);
	const [emailId, setEmailId] = useState<string | null>(publicEmails[0].id);
	const [following, setFollowing] = useState<string[]>(followedSlugs);
	const [category, setCategory] = useState<string | null>(null);
	const [query, setQuery] = useState('');
	// The brand a visitor tried to follow, while the sign-up prompt is open.
	const [signUpFor, setSignUpFor] = useState<Brand | null>(null);
	const [copied, setCopied] = useState<string | null>(null);
	// The studio's two promotions that are on Alder & Oak's brand page.
	const [visibility, setVisibility] = useState<Record<string, Visibility>>({
		p6: 'public',
		p7: 'public'
	});

	const brand = brands.find((b) => b.slug === brandSlug) ?? brands[0];
	const email = publicEmails.find((e) => e.id === emailId) ?? null;

	return {
		screen,
		setScreen,
		viewer,
		setViewer,
		signedIn: viewer === 'reader',
		brand,
		email,
		category,
		setCategory,
		signUpFor,
		copied,
		query,
		setQuery,
		/** The brands in the chosen category whose name, description or category match the search. */
		visibleBrands: brands.filter((b) => {
			if (category !== null && b.category !== category) return false;
			const words = query.trim().toLowerCase();
			return (
				words === '' ||
				[b.name, b.description, b.category].some((text) => text.toLowerCase().includes(words))
			);
		}),

		openBrand: (target: Brand) => {
			setBrandSlug(target.slug);
			setEmailId(target.emails[0]?.id ?? null);
			setScreen('brand');
		},
		openEmail: (target: PublicEmail | null) => {
			if (target) setBrandSlug(target.brand.slug);
			setEmailId(target?.id ?? null);
		},
		/** Opens an email on its own page, as a shared link would. */
		openEmailPage: (target: PublicEmail) => {
			setBrandSlug(target.brand.slug);
			setEmailId(target.id);
			setScreen('email');
		},

		isFollowing: (target: Brand) => following.includes(target.slug),
		/** Signed in: follow or unfollow. Signed out: ask them to sign up first. */
		toggleFollow: (target: Brand) => {
			if (viewer === 'visitor') {
				setSignUpFor(target);
				return;
			}
			setFollowing((current) =>
				current.includes(target.slug)
					? current.filter((slug) => slug !== target.slug)
					: [...current, target.slug]
			);
		},
		closeSignUp: () => setSignUpFor(null),
		/** Stands in for Clerk's sign-up: they come back signed in, following the brand. */
		finishSignUp: () => {
			if (signUpFor) setFollowing((current) => [...current, signUpFor.slug]);
			setSignUpFor(null);
			setViewer('reader');
		},

		copyLink: (target: PublicEmail) => {
			setCopied(target.id);
			setTimeout(() => setCopied((current) => (current === target.id ? null : current)), 2000);
		},

		visibilityOf: (key: string): Visibility => visibility[key] ?? 'subscribers',
		setVisibilityOf: (key: string, value: Visibility) =>
			setVisibility((current) => ({ ...current, [key]: value }))
	};
}

export type BrandsState = ReturnType<typeof useBrands>;

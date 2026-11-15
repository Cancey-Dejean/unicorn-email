'use client';

// Mock state shared by the three verification options (issue 65). A publisher proves they own
// their website by adding a TXT record (or a meta tag); once it's found, an admin approves it, and
// readers see the verified mark. Verified publishers' sends skip review (issue 64).
import { useState } from 'react';
import { publishers } from '@/designs/mock/data';

export const publisher = publishers.alderOak;
export const domain = 'alderandoak.com';
export const token = 'unicorn-email-verify=8f3c2a91d7e44b0c';
export const metaTag = `<meta name="unicorn-email-verify" content="8f3c2a91d7e44b0c">`;

/**
 * - start: not asked yet
 * - added: the record is waiting to be found ("Check now")
 * - checking: looking it up
 * - missing: looked, not there yet
 * - review: found; an admin decides
 * - verified / declined
 */
export type Step = 'start' | 'added' | 'checking' | 'missing' | 'review' | 'verified' | 'declined';

export const steps: Step[] = ['start', 'added', 'missing', 'review', 'verified', 'declined'];

export const stepLabels: Record<Step, string> = {
	start: 'Not verified',
	added: 'Record added',
	checking: 'Checking…',
	missing: 'Record not found yet',
	review: 'Waiting for review',
	verified: 'Verified',
	declined: 'Not approved'
};

export function useVerification(initial: Step = 'start') {
	const [step, setStep] = useState<Step>(initial);
	const [tries, setTries] = useState(0);
	return {
		step,
		setStep,
		/** The first check misses, as DNS takes a while; the second finds it. */
		check: () => {
			setStep('checking');
			setTimeout(() => {
				setTries((n) => n + 1);
				setStep(tries === 0 ? 'missing' : 'review');
			}, 700);
		}
	};
}

export type Verification = ReturnType<typeof useVerification>;

/** What verifying does, said the same way in every option. */
export const benefits = [
	'Your sends go out straight away, without waiting for review.',
	'Readers see a verified mark beside your name, so they know it’s really you.'
];

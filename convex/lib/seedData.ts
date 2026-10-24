// Who and what `vp run seed` creates (issue 34). Shared by `scripts/seed.ts`, which creates the
// people in Clerk, and `convex/seed.ts`, which writes them and their roles to Convex.

/**
 * Clerk development instances accept the verification code 424242 for any address with a
 * `+clerk_test` subaddress, so each person can sign in without a real inbox.
 */
export const seedPeople = {
	admin: { firstName: 'Morgan', lastName: 'Reyes', email: 'morgan+clerk_test@example.com' },
	alderOakDesigner: { firstName: 'Sam', lastName: 'Okafor', email: 'sam+clerk_test@example.com' },
	northwindDesigner: {
		firstName: 'Priya',
		lastName: 'Nair',
		email: 'priya+clerk_test@example.com'
	},
	subscriberOne: { firstName: 'Jordan', lastName: 'Lee', email: 'jordan+clerk_test@example.com' },
	subscriberTwo: { firstName: 'Riley', lastName: 'Chen', email: 'riley+clerk_test@example.com' }
} as const;

export type SeedPerson = keyof typeof seedPeople;

/** Two approved publishers from the design mock data, each with one designer as owner. */
export const seedPublishers = [
	{
		slug: 'alder-oak',
		name: 'Alder & Oak',
		category: 'Home',
		description: 'Solid wood furniture, made to order in small batches.',
		cadence: 'About twice a month',
		owner: 'alderOakDesigner'
	},
	{
		slug: 'northwind-coffee',
		name: 'Northwind Coffee',
		category: 'Food & drink',
		description: 'Single-origin coffee roasted weekly, with first access for followers.',
		cadence: 'Weekly',
		owner: 'northwindDesigner'
	}
] as const satisfies ReadonlyArray<{ owner: SeedPerson } & Record<string, string>>;

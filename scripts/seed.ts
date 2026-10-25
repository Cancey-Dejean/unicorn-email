// `vp run seed` (issue 34): creates the seed people in the Clerk development instance, or finds
// them if they exist, then writes them, the publishers, their roles and the subscribers' inboxes
// to the Convex dev deployment. Safe to run again. Reads CLERK_SECRET_KEY and CONVEX_DEPLOYMENT from .env.local,
// which bun loads.
import { execFileSync } from 'node:child_process';
import { seedPeople, type SeedPerson } from '../convex/lib/seedData';

const secretKey = process.env.CLERK_SECRET_KEY;
if (!secretKey?.startsWith('sk_test_')) {
	throw new Error('Seeding needs a Clerk development key (sk_test_…) in CLERK_SECRET_KEY.');
}
if (!process.env.CONVEX_DEPLOYMENT || process.env.CONVEX_DEPLOYMENT.startsWith('prod:')) {
	throw new Error('Seeding needs a Convex dev deployment in CONVEX_DEPLOYMENT (bunx convex dev).');
}

async function clerk<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`https://api.clerk.com/v1${path}`, {
		...init,
		headers: { authorization: `Bearer ${secretKey}`, 'content-type': 'application/json' }
	});
	if (!response.ok) {
		throw new Error(
			`Clerk ${init?.method ?? 'GET'} ${path}: ${response.status} ${await response.text()}`
		);
	}
	return (await response.json()) as T;
}

/** The Clerk user ID for this seed person, creating the user the first time. */
async function clerkUserId(person: (typeof seedPeople)[SeedPerson]) {
	const query = new URLSearchParams({ email_address: person.email });
	const [existing] = await clerk<{ id: string }[]>(`/users?${query}`);
	if (existing) return existing.id;
	const created = await clerk<{ id: string }>('/users', {
		method: 'POST',
		body: JSON.stringify({
			email_address: [person.email],
			first_name: person.firstName,
			last_name: person.lastName,
			skip_password_requirement: true
		})
	});
	return created.id;
}

const clerkIds = {} as Record<SeedPerson, string>;
for (const [key, person] of Object.entries(seedPeople) as [
	SeedPerson,
	(typeof seedPeople)[SeedPerson]
][]) {
	clerkIds[key] = await clerkUserId(person);
	console.log(`Clerk: ${person.email} is ${clerkIds[key]}`);
}

// --push deploys this checkout's functions first, as `convex dev` would, so a fresh deployment
// has `seed:run`.
execFileSync('bunx', ['convex', 'run', '--push', 'seed:run', JSON.stringify({ clerkIds })], {
	stdio: 'inherit'
});
console.log('Seeded. Sign in as any of them with the verification code 424242.');
console.log('Open a draft printed above in the studio editor at /studio/templates/<templateId>.');

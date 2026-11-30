// Runs the fan-out load test (issue 80, docs/load-testing.md) on a Convex deployment.
//
//   bun scripts/load-test.ts setup 100000 --deployment <name>   make "Load test" and its followers
//   bun scripts/load-test.ts run --deployment <name>            send a campaign, wait, print timings
//   bun scripts/load-test.ts report --deployment <name>         where it is now
//   bun scripts/load-test.ts admin --deployment <name>          time admin user search over them
//   bun scripts/load-test.ts teardown --deployment <name>       delete everything it made
//
// The deployment must have LOAD_TEST=on (`bunx convex env set LOAD_TEST on --deployment <name>`)
// and the code that has `convex/loadTest.ts`. It refuses production.
import { spawnSync } from 'node:child_process';

const [command, ...rest] = process.argv.slice(2);
if (rest.includes('--prod')) {
	console.error('✗ The load test never runs on production.');
	process.exit(1);
}
const deploymentAt = rest.indexOf('--deployment');
if (deploymentAt === -1 || !rest[deploymentAt + 1]) {
	console.error(
		'✗ Name the deployment: --deployment <name>. Not the shared dev deployment CI uses.'
	);
	process.exit(1);
}
const target = ['--deployment', rest[deploymentAt + 1]];
const positional = rest.filter((_, i) => i !== deploymentAt && i !== deploymentAt + 1);

function run(fn: string, args: object = {}): unknown {
	const result = spawnSync(
		'bunx',
		['convex', 'run', `loadTest:${fn}`, JSON.stringify(args), ...target],
		{
			encoding: 'utf8'
		}
	);
	if (result.status !== 0) {
		console.error(result.stderr || result.stdout);
		process.exit(1);
	}
	const out = result.stdout.trim();
	return out ? JSON.parse(out) : null;
}

type Report = {
	publisher?: null;
	followers?: number;
	campaign?: {
		status: string;
		audience: number;
		delivered: number;
		durationMs: number | null;
		perSecond: number | null;
		batches: number | null;
		attempts: number | null;
		lastError: string | null;
	} | null;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

switch (command) {
	case 'setup': {
		const followers = Number(positional[0]);
		run('setUp', { followers });
		console.log(`Making ${followers} followers in batches. Watch with: report`);
		break;
	}
	case 'run': {
		const campaignId = run('start');
		console.log(`Campaign ${String(campaignId)} is going out.`);
		const began = Date.now();
		for (;;) {
			await wait(10_000);
			const { campaign } = run('report') as Report;
			if (!campaign) continue;
			const elapsed = Math.round((Date.now() - began) / 1000);
			console.log(
				`${elapsed}s: ${campaign.status}, ${campaign.delivered} of ${campaign.audience}, ` +
					`${campaign.batches} batches, ${campaign.attempts} retries`
			);
			if (campaign.status !== 'publishing') {
				console.log(JSON.stringify(campaign, null, '\t'));
				process.exit(campaign.status === 'published' ? 0 : 1);
			}
		}
	}
	case 'report':
		console.log(JSON.stringify(run('report'), null, '\t'));
		break;
	case 'admin': {
		// Admin user search and first admin set-up (issue 80), over every follower `setup` made.
		const { followers } = run('report') as Report;
		const last = (followers ?? 1) - 1;
		const lookups: [string, object][] = [
			['everyone (no search)', {}],
			['"load"', { search: 'load' }],
			['"follower"', { search: 'follower' }],
			[`"load follower ${last}"`, { search: `load follower ${last}` }],
			[`"${last}"`, { search: String(last) }],
			['"nobody"', { search: 'nobody' }],
			[`email of follower ${last}`, { email: `load-test-${last}@example.invalid` }]
		];
		let failed = false;
		for (const [label, args] of lookups) {
			const began = Date.now();
			const result = run('adminLookup', args) as {
				found: number;
				more: boolean;
				first: string | null;
			};
			const ms = Date.now() - began;
			console.log(
				`${label}: ${result.found} found${result.more ? ', more' : ''}, first ${result.first}, ${ms} ms`
			);
			if ('email' in args && result.found !== 1) failed = true;
		}
		process.exit(failed ? 1 : 0);
	}
	case 'teardown': {
		run('tearDown');
		for (;;) {
			await wait(5_000);
			const report = run('report') as Report;
			if (report.publisher === null) break;
			console.log('Deleting…');
		}
		console.log('Everything the load test made is deleted.');
		break;
	}
	default:
		console.error(
			'Usage: bun scripts/load-test.ts setup <followers> | run | report | admin | teardown --deployment <name>'
		);
		process.exit(1);
}

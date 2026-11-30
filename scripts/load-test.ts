// Runs the fan-out load test (issue 80, docs/load-testing.md) on a Convex deployment.
//
//   bun scripts/load-test.ts setup 100000 --deployment <name>   make "Load test" and its followers
//   bun scripts/load-test.ts run --deployment <name>            send a campaign, wait, print timings
//   bun scripts/load-test.ts report --deployment <name>         where it is now
//   bun scripts/load-test.ts admin --deployment <name>          time admin user search over them
//   bun scripts/load-test.ts inbox-setup 100000 --deployment <name>   fill follower 0's inbox
//   bun scripts/load-test.ts inbox --deployment <name>          time the inbox as follower 0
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

/** Runs a function; `ok` is false, with the error, when it failed. */
function call(fn: string, args: object = {}, identity?: object) {
	const result = spawnSync(
		'bunx',
		[
			'convex',
			'run',
			fn,
			JSON.stringify(args),
			...target,
			...(identity ? ['--identity', JSON.stringify(identity)] : [])
		],
		{ encoding: 'utf8' }
	);
	if (result.status !== 0) {
		return { ok: false as const, error: (result.stderr || result.stdout).trim() };
	}
	const out = result.stdout.trim();
	return { ok: true as const, value: out ? (JSON.parse(out) as unknown) : null };
}

function run(fn: string, args: object = {}): unknown {
	const result = call(`loadTest:${fn}`, args);
	if (!result.ok) {
		console.error(result.error);
		process.exit(1);
	}
	return result.value;
}

/** Follower 0, whose inbox `inbox-setup` fills. */
const inboxOwner = { issuer: 'load-test', subject: '0', tokenIdentifier: 'load-test|0' };

/** Inbox functions that failed in `timed`. */
let failures = 0;

type Page = { page: { _id: string }[]; isDone: boolean; continueCursor: string };

/** Times one inbox function as follower 0. */
function timed(label: string, fn: string, args: object) {
	const began = Date.now();
	const result = call(fn, args, inboxOwner);
	const ms = Date.now() - began;
	if (result.ok) {
		const value = result.value as Partial<Page> | null;
		const rows = Array.isArray(value?.page) ? `, ${value.page.length} rows` : '';
		console.log(`✓ ${label}: ${ms} ms${rows}`);
	} else {
		const lines = result.error.split('\n');
		const reason =
			lines.find((line) => /Uncaught|Error:/.test(line)) ??
			lines.find((line) => /limit|too many/i.test(line));
		failures++;
		console.log(`✗ ${label}: failed after ${ms} ms: ${reason ?? result.error.slice(0, 300)}`);
	}
	return result;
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
	case 'inbox-setup': {
		const deliveries = Number(positional[0]);
		run('setUpInbox', { deliveries });
		console.log(`Making ${deliveries} deliveries to follower 0. Watch with: report`);
		break;
	}
	case 'inbox': {
		// The inbox's own functions, as the app calls them, over follower 0's inbox (issue 80).
		const first = { numItems: 25, cursor: null };
		const listed = timed('inbox, first page', 'inbox:list', {
			folder: 'inbox',
			paginationOpts: first
		});
		let deep: string | undefined;
		if (listed.ok) {
			let page = listed.value as Page;
			let deepest = 1;
			for (; deepest < 40 && !page.isDone; deepest++) {
				const next = call(
					'inbox:list',
					{ folder: 'inbox', paginationOpts: { numItems: 25, cursor: page.continueCursor } },
					inboxOwner
				);
				if (!next.ok) break;
				page = next.value as Page;
			}
			const last = timed(`inbox, page ${deepest + 1}`, 'inbox:list', {
				folder: 'inbox',
				paginationOpts: { numItems: 25, cursor: page.continueCursor }
			});
			deep = last.ok ? (last.value as Page).page[0]?._id : undefined;
		}
		for (const folder of ['unread', 'favorites', 'archive']) {
			timed(`${folder}, first page`, 'inbox:list', { folder, paginationOpts: first });
		}
		const { publisherId } = run('inboxPublisher') as { publisherId: string };
		timed('inbox from the publisher, first page', 'inbox:list', {
			folder: 'inbox',
			publisherId,
			paginationOpts: first
		});
		timed('inbox, unread only, first page', 'inbox:list', {
			folder: 'inbox',
			unread: true,
			paginationOpts: first
		});
		timed('search "load test 99"', 'inbox:search', {
			text: 'load test 99',
			folder: 'inbox',
			paginationOpts: first
		});
		const counts = timed('folder counts', 'inbox:counts', {});
		if (counts.ok) console.log(`  ${JSON.stringify(counts.value)}`);
		const newest = listed.ok ? (listed.value as Page).page[0]?._id : undefined;
		if (newest) {
			timed('open the newest (get)', 'inbox:get', { deliveryId: newest });
			timed('its place, "1 of n" (neighbors)', 'inbox:neighbors', {
				deliveryId: newest,
				folder: 'inbox'
			});
			timed('its place within the publisher (neighbors)', 'inbox:neighbors', {
				deliveryId: newest,
				folder: 'inbox',
				publisherId
			});
		}
		if (deep) {
			const place = timed('the place of one 1,000 deep (neighbors)', 'inbox:neighbors', {
				deliveryId: deep,
				folder: 'inbox'
			});
			if (place.ok) console.log(`  ${JSON.stringify(place.value)}`);
		}
		process.exit(failures > 0 ? 1 : 0);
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
			'Usage: bun scripts/load-test.ts setup <followers> | run | report | admin | inbox-setup <deliveries> | inbox | teardown --deployment <name>'
		);
		process.exit(1);
}

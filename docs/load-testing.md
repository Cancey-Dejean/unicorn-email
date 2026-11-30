# Load testing the fan-out

- **Issue:** [#80](https://github.com/Cancey-Dejean/unicorn-email/issues/80)
- **Written:** 2026-11-30
- **Target (proposed, for the owner to confirm):** a campaign to **100,000** followers is delivered within **15 minutes** of starting, with no batch failing for good.

## How the fan-out scales

A campaign goes out in batches of 200 followers (`convex/fanout.ts`), one mutation each, each scheduling the next. 100,000 followers is 500 batches in a row. A batch that fails is retried with backoff, and a cron restarts a chain that was lost. So the time is roughly 500 times one batch, and nothing in a batch grows with the audience.

What did grow with the audience was counting it: `followerCount` read every active subscription in one transaction, past Convex's read limits at this size, so publishing, the studio and the admin pages would have failed for a publisher with 100,000 followers. The count is now kept in `followerCounts` as follows and unfollows happen (`convex/lib/followers.ts`).

## Running it

It runs on a Convex deployment of its own, **never production and never the shared dev deployment CI uses**: 100,000 followers is 200,000 documents to make, 100,000 deliveries, and the same again to delete, and on the shared deployment it would slow CI and count against its usage.

1. Push this code to the deployment, and turn the test on there:

   ```bash
   bunx convex env set LOAD_TEST on --deployment <name>
   ```

2. Make the publisher and its followers. `report` shows the count rising; it's done when it reads 100,000.

   ```bash
   bun scripts/load-test.ts setup 100000 --deployment <name>
   ```

3. Send the campaign. It prints progress every 10 seconds and the timings at the end, and exits non-zero if the campaign didn't finish as published.

   ```bash
   bun scripts/load-test.ts run --deployment <name>
   ```

4. Record the result below, then delete everything it made and turn it off:

   ```bash
   bun scripts/load-test.ts teardown --deployment <name>
   ```

   ```bash
   bunx convex env remove LOAD_TEST --deployment <name>
   ```

`convex/loadTest.test.ts` runs the same steps at a small size in `vp test`.

## Results

| Date       | Deployment      | Followers | Fan-out time | Per second | Batches | Retries | Target met          |
| ---------- | --------------- | --------- | ------------ | ---------- | ------- | ------- | ------------------- |
| 2026-11-30 | `dev/load-test` | 100,000   | 17 min 15 s  | 97         | 501     | 0       | No: 2 min 15 s over |

**What it showed.** Every follower got the promotion exactly once, with no batch retried and nothing stalled. The time is steady at about 2.1 seconds per batch of 200 from the first batch to the last, so it grows in a straight line with the audience: about 10 seconds per 1,000 followers. Seeding the 100,000 followers took about 90 seconds.

**Meeting the target.** The batches run one after another, so the fan-out's speed is one mutation's. Two ways to go faster, each a change to `convex/fanout.ts` to measure with this test:

- **Larger batches.** 400 followers a batch halves the number of batches. Each batch still has to fit a mutation's read and write limits: several reads and one write per follower today.
- **Several chains at once.** Split the subscriptions into ranges and fan each out separately. Deliveries stay at most once per follower (`by_campaign_subscriber`), but the campaign's `delivered` count would need to be added up across chains.

## Known limits it doesn't cover

- **Admin user search** (`admin.users`) and **first admin set-up** read every user. With 100,000 users they would fail the same way the follower count did. They need an index-backed search before the user count gets there.
- **Inbox pagination at large row counts** is in the plan's performance tests and isn't part of this run.

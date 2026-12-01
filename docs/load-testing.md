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

4. Time admin user search and first admin set-up over the same users. Each follower has a name and email (`Load Follower <n>`, `load-test-<n>@example.invalid`), so there are 100,000 users to look through. It exits non-zero if the email lookup doesn't find exactly one.

   ```bash
   bun scripts/load-test.ts admin --deployment <name>
   ```

5. Record the result below, then delete everything it made and turn it off:

   ```bash
   bun scripts/load-test.ts teardown --deployment <name>
   ```

   ```bash
   bunx convex env remove LOAD_TEST --deployment <name>
   ```

`convex/loadTest.test.ts` runs the same steps at a small size in `vp test`.

## Results

| Date       | Deployment      | Followers | Batch size | Fan-out time | Per second | Batches | Retries | Target met          |
| ---------- | --------------- | --------- | ---------- | ------------ | ---------- | ------- | ------- | ------------------- |
| 2026-11-30 | `dev/load-test` | 100,000   | 200        | 17 min 15 s  | 97         | 501     | 0       | No: 2 min 15 s over |
| 2026-11-30 | `dev/load-test` | 100,000   | 500        | 6 min 40 s   | 250        | 201     | 0       | Yes                 |

Both runs delivered to all 100,000 followers once, with no batch retried and nothing stalled. Seeding the followers took about 90 seconds each time.

**The first run** took about 2.1 seconds per batch of 200, steady from the first batch to the last, so the time grew in a straight line with the audience. Each follower cost about seven reads: the batch and `deliver` both checked for an existing delivery, and `deliver` read the campaign, revision, publisher and subscription again for every follower.

**The second run** reads the revision once per batch and passes each subscription from the page, which is already the consent check, to `insertDelivery`: two reads and one write per follower. With batches of 500 that's about 2 seconds per batch, 2.5 times as fast overall, and about 4 seconds per 1,000 followers.

**If it needs to go faster still,** the batches run one after another, so the next step is several chains at once, each over its own range of subscriptions. Deliveries would stay at most once per follower (`by_campaign_subscriber`), but the campaign's `delivered` count would need adding up across chains.

## Admin user search

`admin.users` and first admin set-up (`admin.makeFirstSuperAdmin`) used to read every user, which Convex refuses past 32,000 documents in one query. They now use indexes (`convex/lib/userSearch.ts`):

- **No search** lists the first 100 users by name from `by_deleted_name`.
- **A search** reads the `search_text` search index over each user's name and email as lowercase words. A user matches when every search word starts one of their words, so `han oka` finds Hannah Okafor, and `alderandoak` finds an email at alderandoak.com. Unlike before, a search no longer matches from the middle of a word. Each word is looked up on its own, up to 512 users each, and the fewest candidates are filtered; when a word is too common to narrow it down, the page says there are more.
- **First admin set-up** looks the email up in `by_email`.

Users made before this need their search text written once per deployment (`users:backfillSearchText`, see `docs/production.md`).

| Date       | Deployment      | Users   | No search | `load`             | `follower`         | `load follower 99999` | `99999`    | `nobody`   | Email lookup |
| ---------- | --------------- | ------- | --------- | ------------------ | ------------------ | --------------------- | ---------- | ---------- | ------------ |
| 2026-11-30 | `dev/load-test` | 100,001 | 0.71 s    | 2.47 s (100, more) | 1.79 s (100, more) | 1.35 s (1)            | 0.73 s (1) | 0.72 s (0) | 0.68 s (1)   |

Times are wall-clock for each `bunx convex run`, so each includes about 0.7 s of CLI start-up: `nobody`, which reads nothing, took 0.72 s. Every lookup returned the right users, with `more` only where a word was too common to narrow it down. Before this, each of these read all 100,001 users, past Convex's limit of 32,000 documents per query, so none of them would have worked. Making the 100,000 users, now with names, emails and search text, took about two minutes.

## A large inbox

The plan's other performance test is inbox pagination at large row counts. `inbox-setup` fills one follower's inbox (follower 0, identity `{ issuer: 'load-test', subject: '0' }`) with as many deliveries as asked: every 3rd read, every 10th archived, every 50th a favorite. `inbox` then calls the inbox's own functions as that follower, the way the app does, 25 rows a page:

```bash
bun scripts/load-test.ts setup 1 --deployment <name>
bun scripts/load-test.ts inbox-setup 100000 --deployment <name>
bun scripts/load-test.ts inbox --deployment <name>
bun scripts/load-test.ts teardown --deployment <name>
```

**2026-11-30, `dev/load-test`, one inbox of 100,000 deliveries**:

| Function                                   | Result     | Time                 |
| ------------------------------------------ | ---------- | -------------------- |
| `inbox.list`, Inbox, first page            | 25 rows    | 0.76 s               |
| `inbox.list`, Inbox, page 41               | 25 rows    | 0.72 s               |
| `inbox.list`, Unread / Favorites / Archive | 25 rows    | 0.75 / 0.69 / 0.69 s |
| `inbox.list`, one publisher                | 25 rows    | 0.73 s               |
| `inbox.list`, Inbox, unread only           | 25 rows    | 0.76 s               |
| `inbox.search`, "load test 99"             | 25 rows    | 0.70 s               |
| `inbox.get`, the newest                    | Opened     | 0.73 s               |
| `inbox.counts`, the folder tabs            | **Failed** | 4.05 s               |
| `inbox.neighbors`, "1 of n" in the reader  | **Failed** | 4.02 s               |

Times include about 0.7 s of CLI start-up, so paging, filtering, searching and opening are as fast at 100,000 deliveries as with a few: each reads one page from an index.

**`counts` and `neighbors` failed** with "Too many documents read in a single function execution (limit: 32000)". Both read every delivery in the inbox, so they stopped working once one subscriber had about 32,000 deliveries. Deliveries are kept until the subscriber deletes them or their account (`docs/retention.md`), so a subscriber who follows many brands for years would get there.

**The fix:**

- **Folder counts are stored** in `inboxCounts`, one row per subscriber, changed in the same transaction as each delivery that arrives or changes (`convex/lib/inboxCounts.ts`), as `followerCounts` is for followers. Taken-down promotions still count in the row; `counts` takes off the subscriber's deliveries of each one (`promotions.by_status`, `inboxDeliveries.by_subscriber_promotion`). An inbox with no row yet is counted from its deliveries, as before, and stored the first time one changes.
- **The reader's place is read around the delivery.** Previous and next come from the folder's index on either side of it. Its place is counted up to `maxPlace` (1,000) deliveries in; past that the reader leaves out "3 of 8" and keeps previous and next. The total is the stored count, or for a view filtered by publisher or unread, counted the same way up to 1,000.

**2026-11-30, `dev/load-test`, the fix, one inbox of 100,000 deliveries** (made in 1 min 27 s):

| Function                                     | Result                                  | Time                 |
| -------------------------------------------- | --------------------------------------- | -------------------- |
| `inbox.list`, Inbox, first page / page 41    | 25 rows                                 | 0.87 / 1.02 s        |
| `inbox.list`, Unread / Favorites / Archive   | 25 rows                                 | 0.96 / 1.04 / 0.87 s |
| `inbox.list`, one publisher / unread only    | 25 rows                                 | 0.86 / 0.79 s        |
| `inbox.search`, "load test 99"               | 25 rows                                 | 1.01 s               |
| `inbox.counts`                               | 90,000 / 60,000 / 2,000 / 10,000, exact | 0.72 s               |
| `inbox.get`, the newest                      | Opened                                  | 0.95 s               |
| `inbox.neighbors`, the newest                | 1 of 90,000                             | 0.79 s               |
| `inbox.neighbors`, the newest, one publisher | Placed                                  | 1.08 s               |
| `inbox.neighbors`, one 1,000 deep            | 1,001 of 90,000                         | 1.20 s               |

Every function worked. Times again include about 0.7 s of CLI start-up.

## Known limits it doesn't cover

- **A label's place in the reader** is still worked out from all of that label's deliveries, as labels are applied by hand.
- **Taken-down promotions** are read on every `counts` call. That's fine while they're rare; thousands of them would slow the folder tabs.

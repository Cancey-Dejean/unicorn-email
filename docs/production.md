# Running Unicorn Email in production

Production is the Next.js app on Vercel, Convex for data and Clerk for sign-in. Merging to `main` deploys both the app and the Convex functions. Other branches don't deploy.

**Who responds:** Cancey Dejean owns production and every incident. Sentry's alerts go to their email.

**Live since 12 November 2026** at https://unicornemail.com, with Sentry since 13 November 2026. Issue #59 stays open until the checks under "After the first deploy" are done and a rollback has been tried once.

| Service | Production                                                                       |
| ------- | -------------------------------------------------------------------------------- |
| Vercel  | Project `unicorn-email`. `unicornemail.com`, with `www` redirecting to it (308)  |
| Convex  | Deployment `quick-guanaco-269`                                                   |
| Clerk   | The Unicorn Email app's production instance, at `https://clerk.unicornemail.com` |

## Plans

| Service | Plan             | What that means                                                                                                               |
| ------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Vercel  | Hobby            | Non-commercial only. Move to Pro before Unicorn Email charges or otherwise earns anything.                                    |
| Convex  | Free             | No exception reporting or log streams, and backups are manual. Check whether production shares the 1 GB monthly I/O with dev. |
| Sentry  | Developer (free) | One user, with email alerts.                                                                                                  |
| Clerk   | Check on sign-up | The production instance needs a domain you control, with access to its DNS.                                                   |

## Keeping secrets off the screen

Copy a secret, then pipe it in, so it never appears in the terminal, shell history or a chat with an AI agent:

```bash
pbpaste | bunx convex env set --prod CLERK_WEBHOOK_SECRET
pbpaste | vercel env add CLERK_SECRET_KEY production
```

`bunx convex deployment token create` writes the new deploy key to **stderr**, not stdout. Piping only stdout passes on nothing, and `2>&1` shows the key on screen. A key that was shown anywhere should be deleted with `bunx convex deployment token delete <name> --prod`.

## How production was set up

The order used on 12 November 2026, for rebuilding it or setting up another environment.

1. **Convex.** Every project already has a production deployment, so there's nothing to create. Don't make the deploy key until step 6: once Vercel has it, every build of `main` deploys functions, and they won't deploy before step 3.
2. **Clerk.** Create the production instance for the domain (in the dashboard, or `create_production_instance` with the Clerk tools). It copies the development instance's settings, including the `convex` JWT template, with Organizations off.
   - Add the five CNAME records it lists in Cloudflare, set to **DNS only**. Proxied records stop Clerk verifying the domain and issuing certificates.
   - Customize the session token (Configure → Sessions) as in [ADR-001's amendment](adr/001-clerk-convex-auth.md#amendment-15-november-2026-reverification-for-privileged-admin-actions-issue-65): `aud: "convex"` plus `name`, `email` and `picture`, and set the production `CLERK_SECRET_KEY` on the Convex production deployment. Without both, privileged admin actions keep asking the admin to confirm it's them (issue 65).
   - Clerk's shared Google credentials only work in development. "Continue with Google" needs your own Google OAuth client ID and secret, added in the production instance's SSO settings.

3. **Convex settings.**

   ```bash
   bunx convex env set --prod CLERK_JWT_ISSUER_DOMAIN https://clerk.unicornemail.com
   ```

4. **Clerk webhook.** On the production instance, add an endpoint at `https://quick-guanaco-269.convex.site/clerk-users-webhook`, subscribed to `user.created`, `user.updated` and `user.deleted`. Set its signing secret with `pbpaste`, as above. The development instance needs its own endpoint and secret, on the development deployment. Without it, profile changes and deletions in Clerk never reach Convex, because `ensureUser` only creates a user's row.
5. **Sentry.** The project is `unicorn-email` in the `gardern-east` organization, set up with `npx @sentry/wizard@latest -i nextjs --saas --org gardern-east --project unicorn-email`. The wizard is built for a fresh install: keep its `.gitignore` line and the Sentry MCP config, and drop its example page, its `sentry.*.config.ts` files and its formatting changes, since `lib/error-reporting.ts` already sets Sentry up. It saves an auth token for source maps in the git-ignored `.env.sentry-build-plugin`. Add an alert that emails you by name (Notify → Member) when an issue is new, escalates or regresses, and use its Send Test Notification button. The default "high priority issues" rule notifies suggested assignees or recently active members, and on a new project that reached no one. In the project's Security & Privacy settings, turn on **Prevent Storing of IP Addresses**: the SDK sends no IP address, but without it Sentry records the one each report comes from.
6. **Vercel.** `vercel.json` sets the build command and limits deploys to `main`. Set these for the Production environment only:

   | Variable                                          | Value                                    |
   | ------------------------------------------------- | ---------------------------------------- |
   | `CONVEX_DEPLOY_KEY`                               | A production deploy key, made as below   |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`               | `pk_live_…` from the production instance |
   | `CLERK_SECRET_KEY`                                | `sk_live_…` from the production instance |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL`                   | `/sign-in`                               |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_URL`                   | `/sign-up`                               |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/`                                      |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/`                                      |
   | `NEXT_PUBLIC_SENTRY_DSN`                          | From step 5                              |
   | `SENTRY_AUTH_TOKEN`                               | From step 5                              |

   The build sets `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL` itself, so leave them out, along with `CONVEX_DEPLOYMENT`. To make the deploy key and hand it to Vercel without showing it, run this from the project folder, with `<linked folder>` a folder linked to the Vercel project:

   ```bash
   key=$(bunx convex deployment token create vercel-production --prod 2>&1 | grep -oE 'prod:[a-z0-9-]+\|[A-Za-z0-9+/=_-]+'); printf '%s' "$key" | (cd <linked folder> && vercel env add CONVEX_DEPLOY_KEY production); unset key
   ```

   Add `unicornemail.com` and `www.unicornemail.com` to the project, with `www` redirecting to the apex. In Cloudflare, either an A record to `76.76.21.21` or a CNAME to the target Vercel shows works, set to DNS only. Then redeploy the latest `main` to production, without the build cache.

7. **First admin.** Sign up on the live site, then make yourself the SuperAdmin. This works only while there is none, and it prints nothing when it succeeds. The role is a row in `platformRoles`, not a field on the user:

   ```bash
   bunx convex run --prod admin:makeFirstSuperAdmin '{"email":"<the email you signed up with>"}'
   ```

8. **Check the webhook.** In Clerk, the production endpoint's Message Attempts should show your `user.created` as succeeded. A `400 Invalid signature` means the secret on Convex doesn't match the endpoint's.

Never run `vp run seed` against production. It refuses a live Clerk key or a production deployment.

### Before production existed

Without `CONVEX_DEPLOY_KEY`, `scripts/vercel-build.sh` only builds the app, against the `NEXT_PUBLIC_CONVEX_URL` set in Vercel. That let the app run on Vercel against the development deployment and Clerk instance before production was ready, and a Vercel build never pushes functions to the shared development deployment.

## Content origin

**On in production since 14 November 2026:** both settings are set on `quick-guanaco-269` and the flag is on. A bad link gets `403` there, so the route is set up. There were no brands yet, so no promotion had loaded from it; that is the last check below.

Published promotions can be served from the Convex site instead of inside the app's page (issue 61, [ADR-002](adr/002-content-trust-boundary.md#the-content-origin)). It needs two settings on each deployment. The secret is made and set in one step, so it never appears on screen:

```bash
openssl rand -hex 32 | bunx convex env set --prod CONTENT_SIGNING_SECRET
bunx convex env set --prod CONTENT_FRAME_ANCESTORS https://unicornemail.com
```

`CONTENT_FRAME_ANCESTORS` lists the app origins allowed to frame promotions, separated by spaces. Development needs the local ones instead (`http://localhost:3000 http://localhost:5173 http://localhost:41873 http://localhost:5180`). Then turn the frames over to it with the `contentOrigin` flag (issue 62). It takes effect at once for everyone, and turning it off is the rollback, with no deploy:

```bash
bunx convex run --prod featureFlags:set '{"name": "contentOrigin", "enabled": true}'
bunx convex run --prod featureFlags:set '{"name": "contentOrigin", "enabled": false}'
```

Without both settings, or with the flag off, no links are issued and promotions render in place, as before. Changing the secret invalidates every link already handed out; readers get new ones on their next view. A change to `CONTENT_FRAME_ANCESTORS` reaches a reader's browser only once their cached copy expires, within two hours.

## Frames server

The third origin for interactive promotions (issue 75, [ADR-004](adr/004-interactive-promotions.md#the-third-origin)) is the `unicorn-email-frames` Vercel project, at `https://unicorn-email-frames.vercel.app` until a registered domain (#270). It isn't connected to Git. CI builds it with no secrets and no network (`scripts/build-frames.ts`), framed only by `https://unicornemail.com` and reading from `quick-guanaco-269`, and the **Deploy the frames server** job uploads it on every push to `main`. That job needs a `VERCEL_TOKEN` repository secret, a token scoped to the canceydejeans-projects team; without it the job is skipped.

It holds no secret. It passes each reader's signed link to the Convex site's `/interactive/` route, which checks the link and returns the content. Until the `interactivePromotions` flag is on, that route answers `404` for everything, so the frames server serves nothing:

```bash
bunx convex run --prod featureFlags:set '{"name": "interactivePromotions", "enabled": false}'
```

The app links readers to it only when the Convex deployment knows its origin. Set it once, on each deployment that should issue links; without it no interactive links are issued and every reader sees the static fallback, whatever the flag says:

```bash
bunx convex env set --prod FRAMES_ORIGIN https://unicorn-email-frames.vercel.app
```

The flag stays off until #63's review and #76's components are done (ADR-004, "Order of work"). Turning it off later, or withdrawing a component version in the registry, switches open readers to the static fallback and stops links already handed out (ADR-004, "Kill switches").

## Plans

Plans and their limits (issue 78) are off until the `plans` flag is on. **The prices and limits in `convex/lib/plans.ts` are placeholders, and no payment service is connected:** set the real ones, and connect one, before turning it on. From then on every brand without a plan is on Starter, so put existing brands on theirs first. Turning the flag off lifts every limit at once:

```bash
bunx convex run --prod plans:set '{"slug": "alder-oak", "plan": "studio"}'
bunx convex run --prod featureFlags:set '{"name": "plans", "enabled": true}'
bunx convex run --prod featureFlags:set '{"name": "plans", "enabled": false}'
```

The owner is emailed from `studio@unicornemail.com` when four fifths of a limit is used, with the same settings as the team invites below.

## Team invite emails

Team invites (issue 69) are emailed from `invites@unicornemail.com` through Resend, with the Convex Resend component. The `unicornemail.com` domain is verified in Resend with sending on and open and click tracking off. Each deployment needs an API key, pasted straight in so it never appears on screen, and the app's origin for the link in the email:

```bash
pbpaste | bunx convex env set --prod RESEND_API_KEY
bunx convex env set --prod SITE_URL https://unicornemail.com
```

Development uses the local origin instead (`http://localhost:41873`). Without `RESEND_API_KEY` the emails fail in the component's queue and without `SITE_URL` the action stops with an error; either way the invite is still made, and Copy link on the Team page still works. `RESEND_TEST_MODE=true` limits a deployment to Resend's test addresses (`delivered@resend.dev`). Sent emails are listed in the Convex dashboard under the `resend` component.

## Test followers

Development only: topic sends need groups of 10 followers and two-subject tests need 400, more than the seed has. `convex/testFollowers.ts` adds made-up ones to a publisher, with no accounts and no email, and is refused unless `SITE_URL` is a localhost address:

```bash
bunx convex run testFollowers:add '{"slug":"alder-oak","total":450}'
```

During a two-subject test, `testFollowers:open` with `{"slug":"alder-oak","a":15,"b":40}` opens that percentage of each subject's copies, so there is a winner. `testFollowers:remove` with `{"slug":"alder-oak"}` deletes the followers and everything they were sent.

## Notifications

Notifications (issue 71) are opt-in notices that a promotion arrived. The digest is emailed from `digest@unicornemail.com` through the same Resend setup as team invites, so it needs `RESEND_API_KEY` and `SITE_URL` too. A cron runs every hour on the hour and sends each subscriber's digest at 8am in their own time zone (weekly ones on Monday), skipping anyone with nothing new. Each digest has a one-click unsubscribe link to this deployment's `/digest/unsubscribe` route, which only turns email notifications off.

A subscriber can choose an email for each promotion as it arrives instead of a digest. Those come from `inbox@unicornemail.com`, on the same domain and settings, one per delivery with the same unsubscribe link. They count against Resend's sending limits one for one, so watch them as followers opt in.

Browser notifications use Web Push with a VAPID key pair per deployment. Generate a pair and set both halves without showing them:

```bash
keys=$(bun -e "import {generateVAPIDKeys} from 'web-push'; console.log(JSON.stringify(generateVAPIDKeys()))")
printf %s "$keys" | jq -r .publicKey | tr -d '\n' | bunx convex env set --prod VAPID_PUBLIC_KEY
printf %s "$keys" | jq -r .privateKey | tr -d '\n' | bunx convex env set --prod VAPID_PRIVATE_KEY
unset keys
```

The app reads the public key from Convex (`notifications.pushPublicKey`), so Vercel needs nothing. Without the keys, browser notifications can't be turned on and nothing is pushed; the digest still works. Changing the keys stops every browser already subscribed, which then needs turning on again. Development's keys were set on 16 November 2026.

## Review gate

Sends from a publisher who isn't verified are held for an admin to approve or reject (issue 64). New publishers start unverified; an admin verifies them once they're trusted. When the gate first reached a deployment, the publishers already on it were verified once, so they kept publishing as before:

```bash
bunx convex run publishers:verifyExisting '{"before": <the deploy time in ms>}'
```

Done on development on 14 November 2026. Production had no publishers then, so it needed nothing.

## User search

Admin user search (issue 80) reads a search index over each user's `searchText`, their name and email as lowercase words. New and updated users get it as they're written. Users made before it reached a deployment don't show up in search until it's written for them, once, after the deploy:

```bash
bunx convex run --prod users:backfillSearchText
```

It works through every user in batches of 500, scheduling itself, and is safe to run again. Drop `--prod` for development.

## After the first deploy

Check each of these on the live site:

- [ ] Signing up, following a publisher and opening a promotion all work.
- [ ] The opened promotion loads from the content origin: its frame's `src` starts with `https://quick-guanaco-269.convex.site/content/`, in the inbox and on the brand's public page. If it doesn't load, turn the `contentOrigin` flag off (above) and readers fall back at once.
- [ ] `/admin` opens for the SuperAdmin and no one else.
- [x] `/design` returns a 404 (checked 12 November 2026).
- [x] A branch pushed to GitHub doesn't create a Vercel deployment (checked 13 November 2026).
- [x] A deliberate test error reaches Sentry with a readable stack trace, pointing at the source file and line (checked 13 November 2026).
- [x] The alert email for a new Sentry issue arrives (checked 14 November 2026).
- [x] Sentry sets no cookies or browser storage; every cookie is Clerk's (checked 13 November 2026, policy updated).
- [ ] Before any public launch, finish `docs/privacy-policy.md`, so `/privacy` is no longer a draft.
- [x] A rollback works, as below (tried 13 November 2026).
- [ ] Update `docs/launch-checklist.md`, which has only been run on development. Repeat the signed-out and subscribers-only checks by hand on the live site.

## Errors

| Where it happens                                 | Where it shows                                      |
| ------------------------------------------------ | --------------------------------------------------- |
| In the browser, including a failed Convex call   | Sentry, with an email alert                         |
| On the Next server                               | Sentry, with an email alert                         |
| A background Convex job, such as fan-out or cron | **Only** the Convex dashboard's logs, with no alert |

Refusals the app explains on screen, such as a rate limit, aren't reported. Ad blockers can stop some browser reports reaching Sentry.

Convex's Pro plan adds exception reporting and would close the background gap. Until then, read the Convex logs after each send and at least once a week.

## Backups

The Free plan has no automatic backups, and keeps two at most.

- **Every week, and before any risky schema change:** Convex dashboard → Backups → Backup Now, with file storage included.
- **Keep nothing longer than 7 days.** Backups last 7 days, and the privacy policy promises deleted accounts leave them within that time. Delete any downloaded copy too.
- **Not in a backup:** code, configuration, environment variables and pending scheduled functions.

## Rollback

**The app only:** in Vercel, open Deployments, pick the last good one and choose Instant Rollback, or from a folder linked to the project:

```bash
vercel rollback <last good deployment URL>
```

It takes a few seconds and works on Hobby. It doesn't touch Convex, so use it only when that deployment still works with the current Convex functions. While rolled back, new deploys of `main` build but don't go live. When the fix is ready, promote a deploy to go back to normal:

```bash
vercel promote <deployment URL> --yes
```

Tried on 13 November 2026: rolled back to the previous deploy, checked the live site served it, then promoted the latest again.

**The app and Convex functions:** revert the merge on `main`:

```bash
git revert -m 1 <merge commit>
```

Pushing that deploys both through the normal build. A schema change has to stay compatible with the data already stored, or Convex refuses the deploy, so make schema changes in steps that can be undone.

**Data:** restore a backup from the Convex dashboard, only as a last resort. It replaces current data, so anything since that backup is lost, including new accounts and any deletions. Take a backup of the current state first, and redo any account deletions made since the restored backup.

## If something goes wrong

1. Look at Sentry, then the Vercel and Convex logs, to see what's failing and since when.
2. If the last deploy caused it, roll back as above before investigating further.
3. If a publisher or a promotion is the problem, suspend it or take it down from `/admin`.
4. If personal data may have been exposed, get legal advice straight away. Notification deadlines can be short.
5. Write down what happened and what changes, and file an issue for each follow-up.

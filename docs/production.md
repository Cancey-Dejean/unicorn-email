# Running Unicorn Email in production

Production is the Next.js app on Vercel, Convex for data and Clerk for sign-in. Merging to `main` deploys both the app and the Convex functions. Other branches don't deploy.

**Who responds:** Cancey Dejean owns production and every incident. Sentry's alerts go to their email.

**Not set up yet.** The steps below haven't been run, so they may need correcting the first time. Issue #59 stays open until production deploys from `main` and a rollback has been tried once.

## Plans

| Service | Plan             | What that means                                                                                                               |
| ------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Vercel  | Hobby            | Non-commercial only. Move to Pro before Unicorn Email charges or otherwise earns anything.                                    |
| Convex  | Free             | No exception reporting or log streams, and backups are manual. Check whether production shares the 1 GB monthly I/O with dev. |
| Sentry  | Developer (free) | One user, with email alerts.                                                                                                  |
| Clerk   | Check on sign-up | The production instance needs a domain you control, with access to its DNS.                                                   |

## Before production: on the development services

To see the app working on Vercel before the production services exist, it can run on the development Convex deployment and Clerk instance, the ones `.env.local` uses. `scripts/vercel-build.sh` (the build command) only builds the app when there is no `CONVEX_DEPLOY_KEY`, so a Vercel build never pushes functions to the shared development deployment. Push them the usual way, and only with the owner's OK.

Set these in Vercel for the Production environment, from `.env.local`:

| Variable                                                | Value                                                  |
| ------------------------------------------------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` | The development deployment's URLs                      |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | The development instance's `pk_test_…` and `sk_test_…` |
| The four `NEXT_PUBLIC_CLERK_…_URL` variables            | As in the table under "First deploy"                   |

What to expect:

- It shares data, the seed people and the 1 GB monthly I/O with local development and CI. Use it to look around, not for real people.
- Clerk shows its development-mode notice, and development instances have strict usage limits.
- The functions are whatever was last pushed to the development deployment, which may be from a branch rather than `main`.

When the steps below are done, delete `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` and `CONVEX_DEPLOYMENT` from Vercel, replace the Clerk keys with the live ones, and add `CONVEX_DEPLOY_KEY`.

## First deploy

Do these in order. The domain has to be chosen first.

1. **Convex.** Create the production deployment in the dashboard, then generate a production deploy key.
2. **Clerk.** Create the production instance for the domain and add the DNS records it lists.
   - Create the `convex` JWT template, as on the development instance.
   - Keep Organizations switched off.
   - Add your own Google OAuth credentials for "Continue with Google", and check the other sign-in settings match development.
3. **Convex settings.** Set these on the production deployment:

   ```bash
   bunx convex env set --prod CLERK_JWT_ISSUER_DOMAIN <production Frontend API URL>
   ```

4. **Clerk webhook.** Add an endpoint at `<production Convex site URL>/clerk-users-webhook`, subscribed to `user.created`, `user.updated` and `user.deleted`. Then set its secret:

   ```bash
   bunx convex env set --prod CLERK_WEBHOOK_SECRET <signing secret>
   ```

5. **Sentry.** Create a Next.js project and an auth token. Add an alert rule that emails you when a new issue appears.
6. **Vercel.** Import the GitHub repository. `vercel.json` sets the build command and limits deploys to `main`. Set these for the Production environment only:

   | Variable                                          | Value                   |
   | ------------------------------------------------- | ----------------------- |
   | `CONVEX_DEPLOY_KEY`                               | From step 1             |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`               | `pk_live_…` from step 2 |
   | `CLERK_SECRET_KEY`                                | `sk_live_…` from step 2 |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL`                   | `/sign-in`              |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_URL`                   | `/sign-up`              |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/`                     |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/`                     |
   | `NEXT_PUBLIC_SENTRY_DSN`                          | From step 5             |
   | `SENTRY_ORG`, `SENTRY_PROJECT`                    | From step 5             |
   | `SENTRY_AUTH_TOKEN`                               | From step 5             |

   The build sets `NEXT_PUBLIC_CONVEX_URL` itself. Add the domain, then deploy.

7. **First admin.** Sign up on the live site, then make yourself the SuperAdmin. This works only while there is none:

   ```bash
   bunx convex run --prod admin:makeFirstSuperAdmin '{"email":"<the email you signed up with>"}'
   ```

Never run `vp run seed` against production. It refuses a live Clerk key or a production deployment.

## After the first deploy

Check each of these on the live site:

- [ ] Signing up, following a publisher and opening a promotion all work.
- [ ] `/admin` opens for the SuperAdmin and no one else.
- [ ] `/design` returns a 404.
- [ ] A branch pushed to GitHub doesn't create a Vercel deployment.
- [ ] A deliberate test error reaches Sentry, the alert email arrives, and the stack trace is readable.
- [ ] Sentry sets no cookies. Update the policy with the result.
- [ ] Before any public launch, finish `docs/privacy-policy.md`, so `/privacy` is no longer a draft.
- [ ] A rollback works, as below. Record the date here.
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

**The app only:** in Vercel, open Deployments, pick the last good one and choose Instant Rollback. This doesn't touch Convex, so use it only when that deployment still works with the current Convex functions. Vercel may stop promoting new deploys until you promote one again. Check the current behaviour, and what Hobby allows, when trying this.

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

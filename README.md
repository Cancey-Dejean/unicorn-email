# Unicorn Email

A receive-only promotional inbox. Publishers author promotions in HTML, CSS and Tailwind; subscribers who follow them read those promotions in a familiar inbox, in a reading pane or an immersive full-screen view. No compose, reply or forward.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · Clerk · Convex · Vite+

## Docs

- [Product & implementation plan](docs/PLAN.md) — source of truth for scope, phases and acceptance criteria
- [Design references](docs/design/references.md) — the three options per screen, their Mobbin references, and the pick
- [Designs](designs/README.md) — the design registry and mock data
- [Running in production](docs/production.md) — deploying, errors, backups and rollback
- [Launch checklist results](docs/launch-checklist.md) — what has been checked, and what is still open
- [ADR-003](docs/adr/003-nextjs.md) — why the app moved to Next.js, and [the migration plan](https://github.com/Cancey-Dejean/unicorn-email/issues/112)
- [External security review brief](docs/security/external-review-brief.md) — scope and rules for the review of the content boundary (issue 63)
- [ADR-004](docs/adr/004-interactive-promotions.md) and [its threat model](docs/security/threat-model-interactive-promotions.md) — interactive promotions from approved components (Phase 11)

Phase 1 (design) is signed off. The project is in **Phase 2 — Foundation**: Clerk for sign-in, Convex for data. The signed-off designs are being rebuilt in React as part of the migration.

## Developing

Requires Node 24 and the [Vite+](https://viteplus.dev) CLI (`vp`), which uses bun for packages.

```sh
vp install
vp run dev        # app at http://localhost:41873
```

`vp run dev` runs the project's `dev` script (`next dev`). Plain `vp dev` starts Vite, which can't serve a Next.js app.

### Sign-in and data

The app needs the Clerk and Convex keys to start.

1. Copy `.env.example` to `.env.local` and add the two Clerk keys from a Clerk application with the Convex integration switched on.
2. Run `bunx convex dev` and keep it running; it links a Convex project and writes its URLs to `.env.local`.
3. Run `bunx convex env set CLERK_JWT_ISSUER_DOMAIN <Clerk Frontend API URL>`.
4. In the Clerk dashboard, add a webhook endpoint at `<NEXT_PUBLIC_CONVEX_SITE_URL>/clerk-users-webhook`, subscribed to `user.created` and `user.updated`. Then run `bunx convex env set CLERK_WEBHOOK_SECRET <its signing secret>`. This keeps the Convex `users` table in step with Clerk; without it, a user's row is still created the first time they sign in.
5. Optionally, set up the content origin, which serves published promotions from the Convex site rather than inside the app's page (issue 61, [ADR-002](docs/adr/002-content-trust-boundary.md)): `openssl rand -hex 32 | bunx convex env set CONTENT_SIGNING_SECRET`, then `bunx convex env set CONTENT_FRAME_ANCESTORS "http://localhost:3000 http://localhost:5173 http://localhost:41873 http://localhost:5180"`. Then turn it on with `bunx convex run featureFlags:set '{"name": "contentOrigin", "enabled": true}'`. Without them, or with the flag off, promotions render in place as before. CI's end-to-end tests expect it on for the shared dev deployment.

To get one person per persona, run `vp run seed`. It creates seven users in your Clerk development instance (it refuses a live key) and writes them, seven approved publishers, their roles and an inbox for each subscriber (six reviewed promotions from the Phase 1 designs, in every folder) to the Convex dev deployment. Running it again changes nothing. Run it again after the seed changes, so the e2e tests find what they expect.

| Sign in as                      | Persona                    |
| ------------------------------- | -------------------------- |
| `morgan+clerk_test@example.com` | SuperAdmin                 |
| `sam+clerk_test@example.com`    | Designer, Alder & Oak      |
| `priya+clerk_test@example.com`  | Designer, Northwind Coffee |
| `jordan+clerk_test@example.com` | Subscriber                 |
| `riley+clerk_test@example.com`  | Subscriber                 |

Two more belong to the core-flow e2e test (issue 52), with their own publisher, Core Flow Test Shop, which nobody else follows: `avery-core+clerk_test@example.com` (its designer) and `quinn-flow+clerk_test@example.com` (a subscriber). Each run of the test publishes one promotion there.

Clerk accepts the verification code `424242` for these addresses. Who and what gets seeded is in `convex/lib/seedData.ts`.

Sign in at `/sign-in`; `/` then sends you to your area: `/admin` for a SuperAdmin, `/studio` for a publisher member, `/inbox` for everyone else. How the two services are joined is in [ADR-001](docs/adr/001-clerk-convex-auth.md).

## Checks

```sh
vp check          # format (oxfmt), lint and type check (oxlint)
vp test           # Convex unit tests (Vitest + convex-test)
vp run build      # production build (next build)
vp run test:e2e   # Playwright smoke tests against a production build
vp run storybook  # Storybook on port 6006: composite components, a11y panel, light/dark toolbar
```

The smoke tests sign in as the seeded people, so run `vp run seed` once first and keep Organizations switched off in the Clerk instance: with them on, a new user has to pick an organization before Clerk counts them as signed in. Run `bunx playwright install chromium` once for the browser. In CI the smoke job needs `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CONVEX_URL` (a seeded dev deployment) as repository secrets; without them it is skipped.

Route types (`LayoutProps`, `PageProps`) are generated by `next typegen`, which runs after every install.

# Email Mark

A receive-only promotional inbox. Publishers author promotions in HTML, CSS and Tailwind; subscribers who follow them read those promotions in a familiar inbox, in a reading pane or an immersive full-screen view. No compose, reply or forward.

**Stack:** SvelteKit · Svelte 5 · TypeScript · Tailwind CSS v4 · shadcn-svelte · Clerk · Convex

## Docs

- [Product & implementation plan](docs/PLAN.md) — source of truth for scope, phases and acceptance criteria
- [Design references](docs/design/references.md) — the three options per screen, their Mobbin references, and the pick
- [Designs](designs/README.md) — design work in Svelte and shadcn-svelte, viewed at `/design`
- [Original starter plan](docs/archive/promo-inbox-starter-plan.md) — superseded

Phase 1 (design) is signed off: the approved designs live in `designs/` and are viewed at `/design`. The project is now in **Phase 2 — Foundation**: Clerk for sign-in, Convex for data.

## Developing

Requires Node 24 and pnpm.

```sh
pnpm install
pnpm dev          # app at http://localhost:5173
pnpm storybook    # component workbench at http://localhost:6006
```

### Sign-in and data

The app runs without any keys, but sign-in and Convex stay off until they are set.

1. Copy `.env.example` to `.env.local` and add the two Clerk keys from a Clerk application with the Convex integration switched on.
2. Run `pnpm exec convex dev` and keep it running; it links a Convex project and writes its URLs to `.env.local`.
3. Run `pnpm exec convex env set CLERK_JWT_ISSUER_DOMAIN <Clerk Frontend API URL>`.

Sign in at `/sign-in`. How the two services are joined is in [ADR-001](docs/adr/001-clerk-convex-auth.md).

## Checks

```sh
pnpm check        # svelte-check
pnpm lint         # prettier + eslint
```

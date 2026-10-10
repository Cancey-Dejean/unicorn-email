# Email Mark

A receive-only promotional inbox. Publishers author promotions in HTML, CSS and Tailwind; subscribers who follow them read those promotions in a familiar inbox, in a reading pane or an immersive full-screen view. No compose, reply or forward.

**Stack:** SvelteKit · Svelte 5 · TypeScript · Tailwind CSS v4 · shadcn-svelte · Clerk · Convex

## Docs

- [Product & implementation plan](docs/PLAN.md) — source of truth for scope, phases and acceptance criteria
- [Design references](docs/design/references.md) — the three options per screen, their Mobbin references, and the pick
- [Designs](designs/README.md) — design work in Svelte and shadcn-svelte, viewed at `/design`
- [Original starter plan](docs/archive/promo-inbox-starter-plan.md) — superseded

The project is currently in **Phase 1 — Design**: designs built in `designs/` with Svelte and shadcn-svelte on mock data, viewed at `/design`.

## Developing

Requires Node 24 and pnpm.

```sh
pnpm install
pnpm dev          # app at http://localhost:5173
pnpm storybook    # component workbench at http://localhost:6006
```

## Checks

```sh
pnpm check        # svelte-check
pnpm lint         # prettier + eslint
```

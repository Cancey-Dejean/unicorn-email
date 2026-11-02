# ADR-003: Next.js App Router with shadcn/ui, keeping Convex and Vite+

- **Status:** Accepted, 2026-10-24
- **Context:** [issue 112](https://github.com/Cancey-Dejean/unicorn-email/issues/112) (migration plan)

## Context

The product owner chose to build the app on Next.js instead of the original stack. Phase 2 had only just started: the backend in `convex/` does not depend on the UI framework, and the app had a placeholder home page, sign-in and sign-up, and the ADR-001 spike. Moving now costs the least; every screen built later would add to it.

## Decision

1. **Framework:** Next.js 16 App Router with React 19. Cache Components, Partial Prefetching and the React Compiler are on, as `create-next-app` sets them up.
2. **Scaffold:** `vp create next-app` (create-next-app converted to Vite+ tooling), then `bunx --bun shadcn@latest init --preset bIkeymG --rtl`.
3. **UI kit:** shadcn/ui, `base-vega` style on Base UI, RTL support on. Components are added with `bunx --bun shadcn@latest add <name>` into `components/ui`. Icons come from `lucide-react`.
4. **Toolchain:** Vite+ stays for everything except serving and building. `vp check` formats (oxfmt, in the project's existing style) and lints and type checks (oxlint, type-aware); `vp test` runs Vitest for the Convex tests; `vp install` uses bun. Next serves and builds with Turbopack through the package scripts: `vp run dev`, `vp run build`. Plain `vp dev` and `vp build` start Vite and are not used.
5. **Auth and data:** unchanged in substance. Clerk through `@clerk/nextjs`, Convex through `convex/react` and `ConvexProviderWithClerk`; see the revised [ADR-001](001-clerk-convex-auth.md).
6. **Env vars:** public values use the `NEXT_PUBLIC_` prefix.

## Consequences

- The signed-off Phase 1 designs are rebuilt in React (migration step 2). The mock data and sample promotions in `designs/mock/` carry over; `designs/mock/raw.d.ts` types their `?raw` imports until the rebuild wires them up.
- Storybook is removed until it is re-added for Next.js (issue 99).
- `next typegen` runs after every install so `vp check` can type check the generated route types.
- Instant-navigation validation (Cache Components) can't render Clerk's catch-all sign-in and sign-up pages, so those two pages set `export const instant = false`.

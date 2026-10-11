# ADR-001: Clerk session tokens for one Convex client

- **Status:** Accepted, 2026-10-10. Verified by the product owner at `/spike/auth` against a Clerk development instance and a Convex dev deployment: after sign-in, Convex accepted the token.
- **Context:** issue #28; roles and authorization rules in [PLAN.md](../PLAN.md#roles)

## Context

Clerk establishes identity; Convex holds data and permissions. Convex has to know who is calling every query and mutation, which means the browser's Convex client must send a Clerk-issued token that Convex can validate. The plan asks for one Convex client app-wide and a JWT template named `convex`.

The starting worry was that `convex-svelte` had no auth support and the wiring would be hand-rolled. On current versions it does: `setupAuth()` takes a reactive getter and manages `client.setAuth()` itself.

## Versions

| Package         | Version |
| --------------- | ------- |
| `convex`        | 1.46.0  |
| `convex-svelte` | 0.14.0  |
| `svelte-clerk`  | 1.2.0   |
| `svelte`        | 5.56    |
| `@sveltejs/kit` | 2.68    |

## Decision

1. **Server:** `src/hooks.server.ts` runs `withClerkHandler()` from `svelte-clerk/server`. `src/routes/+layout.server.ts` returns `buildClerkProps(locals.auth())` so the first render knows the session.
2. **Providers, in the root layout:** `<ClerkProvider>` wraps `<ConvexClerk>` (`src/lib/components/providers/convex-clerk.svelte`), which wraps the page.
3. **The one Convex client:** `ConvexClerk` calls `setupConvex(PUBLIC_CONVEX_URL)` once. Nothing else creates a client; components use `useQuery` and `useConvexClient` from `convex-svelte`.
4. **The handshake:** `ConvexClerk` calls

   ```ts
   setupAuth(() => ({
   	isLoading: !clerk.isLoaded,
   	isAuthenticated: !!clerk.session,
   	fetchAccessToken: async ({ forceRefreshToken }) =>
   		(await clerk.session?.getToken({ template: 'convex', skipCache: forceRefreshToken })) ?? null
   }));
   ```

   where `clerk = useClerkContext()` is kept whole, not destructured, so it stays reactive. Sign-in, sign-out and token refresh re-run the getter, and `convex-svelte` sets or clears the client's auth.

5. **Convex side:** `convex/auth.config.ts` trusts the issuer in `CLERK_JWT_ISSUER_DOMAIN` (the Clerk Frontend API URL, set on the Convex deployment) with `applicationID: 'convex'`.
6. **In components:** `useAuth()` from `convex-svelte` says whether Convex has accepted a token. Queries that need a user pass `'skip'` until `auth.isAuthenticated` is true, so they never run unauthenticated and then flip.

## Consequences

- Identity reaches Convex only as a validated token. Roles and memberships are never read from it; they come from Convex tables (issues 30 and 31).
- `ConvexClerk` must render inside `ClerkProvider`, because it reads Clerk's context.
- Server-side Convex calls from SvelteKit `load` functions are not covered here. If they are needed, the server gets its token from `locals.auth().getToken({ template: 'convex' })` and uses a per-request HTTP client; that does not count against "one client" in the browser.
- **Temporary:** when the Clerk or Convex keys are missing, the root layout and the server hook skip Clerk and Convex and render the page bare, so the design prototype at `/design` keeps working. Issue 33 (guarded route groups) makes the keys required.

## How it was verified

1. Create a Clerk application and turn on its Convex integration, which creates the `convex` JWT template.
2. Put `PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local` (see `.env.example`).
3. Run `pnpm exec convex dev`, then `pnpm exec convex env set CLERK_JWT_ISSUER_DOMAIN <Clerk Frontend API URL>`.
4. Open `/spike/auth`, sign in, and confirm "Identity Convex sees" shows the Clerk user ID as `subject`. Sign out and confirm it disappears.

A wrong `CLERK_JWT_ISSUER_DOMAIN` is the failure to expect: sign-in works, but the page shows "No token" because Convex rejects a token from an issuer it does not trust. The right value is the Clerk Frontend API URL, which is also encoded in the publishable key.

`convex/whoami.ts` and `src/routes/spike/auth/` exist only for this check and are removed with issue 33.

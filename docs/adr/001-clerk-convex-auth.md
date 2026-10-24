# ADR-001: Clerk session tokens for one Convex client

- **Status:** Accepted, 2026-10-10. Revised 2026-10-24 for Next.js ([ADR-003](003-nextjs.md)). The original handshake was verified by the product owner at `/spike/auth` against a Clerk development instance and a Convex dev deployment; the Next.js version is re-verified the same way.
- **Context:** issue #28; roles and authorization rules in [PLAN.md](../PLAN.md#roles)

## Context

Clerk establishes identity; Convex holds data and permissions. Convex has to know who is calling every query and mutation, which means the browser's Convex client must send a Clerk-issued token that Convex can validate. The plan asks for one Convex client app-wide and a JWT template named `convex`.

## Versions

| Package         | Version |
| --------------- | ------- |
| `next`          | 16.4    |
| `react`         | 19.3    |
| `@clerk/nextjs` | 7.9     |
| `convex`        | 1.48    |

## Decision

1. **Server:** `proxy.ts` exports `clerkMiddleware()` from `@clerk/nextjs/server`. Every route is public until issue 33 adds guarded route groups.
2. **Providers, in the root layout:** `<ClerkProvider>` sits inside `<body>`, as Clerk requires with Cache Components, and wraps `<ConvexClerk>` (`components/providers/convex-clerk.tsx`), which wraps the page.
3. **The one Convex client:** `ConvexClerk` is a Client Component that creates one `ConvexReactClient(NEXT_PUBLIC_CONVEX_URL)` at module scope. Nothing else creates a client; components use `useQuery`, `useMutation` and `useConvexAuth` from `convex/react`.
4. **The handshake:** `ConvexClerk` renders `<ConvexProviderWithClerk client={convex} useAuth={useAuth}>`, with `useAuth` from `@clerk/nextjs`. It asks Clerk for a token from the `convex` JWT template and re-fetches it on sign-in, sign-out and refresh.
5. **Convex side:** `convex/auth.config.ts` trusts the issuer in `CLERK_JWT_ISSUER_DOMAIN` (the Clerk Frontend API URL, set on the Convex deployment) with `applicationID: 'convex'`.
6. **In components:** `useConvexAuth()` says whether Convex has accepted a token. Queries that need a user pass `'skip'` until `isAuthenticated` is true, so they never run unauthenticated and then flip.
7. **Cache Components:** anything that reads the request on the server (Clerk's catch-all `<SignIn />` and `<SignUp />`, `auth()`, `currentUser()`) renders inside `<Suspense>`. The `(auth)` layout provides that boundary.

## Consequences

- Identity reaches Convex only as a validated token. Roles and memberships are never read from it; they come from Convex tables (issues 30 and 31).
- `ConvexClerk` must render inside `ClerkProvider`, because it reads Clerk's context.
- Server-side Convex calls (Server Components, Server Actions, Route Handlers) are not covered here. If they are needed, the server gets its token from `(await auth()).getToken({ template: 'convex' })` and passes it to `fetchQuery`/`fetchMutation` from `convex/nextjs`; that does not count against "one client" in the browser.
- **Temporary:** when the Clerk or Convex keys are missing, the root layout skips the providers, `proxy.ts` passes requests through, and the auth pages say sign-in is not configured, so the app still runs. Issue 33 makes the keys required.

## How it was verified

1. Create a Clerk application and turn on its Convex integration, which creates the `convex` JWT template.
2. Put `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local` (see `.env.example`).
3. Run `bunx convex dev`, then `bunx convex env set CLERK_JWT_ISSUER_DOMAIN <Clerk Frontend API URL>`.
4. Open `/spike/auth`, sign in, and confirm "Identity Convex sees" shows the Clerk user ID as `subject`. Sign out and confirm it disappears.

A wrong `CLERK_JWT_ISSUER_DOMAIN` is the failure to expect: sign-in works, but the page shows "No token" because Convex rejects a token from an issuer it does not trust. The right value is the Clerk Frontend API URL, which is also encoded in the publishable key.

`convex/whoami.ts` and `app/spike/auth/` exist only for this check and are removed with issue 33.

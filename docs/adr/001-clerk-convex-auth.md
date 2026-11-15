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
- Server-side Convex calls get their token from `getToken({ template: 'convex' })` on Clerk's auth object and pass it to `fetchQuery` from `convex/nextjs` (`lib/access.ts`, used by `proxy.ts` and the route-group layouts). That does not count against "one client" in the browser.
- The Clerk and Convex keys are required (issue 33): without them the app does not start. CI builds with placeholder keys.

## How it was verified

1. Create a Clerk application and turn on its Convex integration, which creates the `convex` JWT template.
2. Put `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local` (see `.env.example`).
3. Run `bunx convex dev`, then `bunx convex env set CLERK_JWT_ISSUER_DOMAIN <Clerk Frontend API URL>`.
4. Open `/spike/auth`, sign in, and confirm "Identity Convex sees" shows the Clerk user ID as `subject`. Sign out and confirm it disappears.

A wrong `CLERK_JWT_ISSUER_DOMAIN` is the failure to expect: sign-in works, but the page showed "No token" because Convex rejects a token from an issuer it does not trust. The right value is the Clerk Frontend API URL, which is also encoded in the publishable key.

`convex/whoami.ts` and `app/spike/auth/` existed only for this check and were removed with issue 33 (they are in git history). The same handshake now shows up in the app: after sign-in, `/` redirects to your area and `/inbox` renders; with a wrong issuer, `users.access` rejects the server's token and the page errors.

## Amendment, 15 November 2026: the session token for reverification (issue 65)

Privileged admin actions (approve, decline, suspend, reinstate, take down, restore, verify, remove verification, decline verification) now need the admin to have proved it's them within the last 10 minutes (`requireRecentSuperAdmin` in `convex/lib/auth.ts`). The proof is Clerk's `fva` claim, which only the **session token** carries; a JWT template can't add it.

- **Clerk:** each instance's session token is customized (Configure → Sessions → Customize session token) with `{"aud": "convex", "name": "{{user.full_name}}", "email": "{{user.primary_email_address}}", "picture": "{{user.image_url}}"}`. With `aud: "convex"`, `ConvexProviderWithClerk` sends the session token itself rather than the `convex` template, so Convex sees `fva` alongside the claims the app reads. The template stays, for server-side calls (`lib/access.ts`), which don't need `fva`.
- **Browser:** `useReverifiedMutation` (`components/admin/use-reverified-mutation.ts`) answers `REVERIFY` with Clerk's `useReverification` prompt, then has the provider fetch a fresh token (`useRefreshConvexAuth`) and tries again.
- **Order matters:** an instance whose session token lacks `aud: "convex"` gives Convex no `fva`, so every privileged action asks again and again. Customize the session token before deploying code that checks it.

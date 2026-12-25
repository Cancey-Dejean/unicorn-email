# Unicorn Email — Product & Implementation Plan

**Status:** Approved 2026-10-10 · **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Clerk, Convex · **Framework:** moved to Next.js in Phase 2, see [ADR-003](adr/003-nextjs.md)

> **Agent instructions:** This document is the source of truth. Work one phase at a time, one issue at a time. Do not mark an issue done until its acceptance criteria pass. If a technical decision must change, write an ADR in `docs/adr/` first. Never weaken tenant isolation, subscriber consent, or untrusted-content isolation. Never build UI in the app before the design gate (three React + shadcn/ui options grounded in Mobbin research, one picked) has been passed for that screen.

## Summary

Unicorn Email is a receive-only promotional inbox. Publishers author promotions in HTML, CSS and Tailwind v4 in a code-first studio; subscribers who have chosen to follow a publisher read those promotions in a familiar inbox, either in a reading pane or in an immersive full-screen view. It is a web-native product, not an SMTP/IMAP mail client: an "email" is an internal inbox delivery pointing at an immutable published web promotion.

Decisions locked for the MVP:

- **Auth:** Clerk (identity only) · **Backend:** Convex (data, files, scheduling, search)
- **UI:** shadcn/ui on Next.js 16 / React 19 / Tailwind v4 · **Design research:** Mobbin MCP
- **Phase 1 is design:** live prototype routes under `app/design/` with mock data, no auth or backend
- **MVP scope:** subscriber inbox + designer studio + publishing, with a light admin
- **Package manager:** bun, through Vite+ (`vp install`)
- **Tracking:** a GitHub milestone per phase, an issue per task, on the Unicorn Email Projects board

### Non-goals for the MVP

- No mailbox sync, IMAP, SMTP receiving, MX records, or Gmail/Outlook integration.
- No compose, reply, forward, or subscriber-to-publisher chat — in UI or API.
- No drag-and-drop WYSIWYG editor.
- No designer-authored JavaScript or component execution (see Phase 11).
- No recommendation algorithm, ad exchange, or behavioral profiling.
- No HTML-email compatibility compiler; external email is for transactional notices only (Phase 10).

## Roles

| Capability                                                             | SuperAdmin                      | Designer                | Subscriber | Visitor (signed out) |
| ---------------------------------------------------------------------- | ------------------------------- | ----------------------- | ---------- | -------------------- |
| Approve / suspend publishers, take down promotions                     | Yes, audited                    | No                      | No         | No                   |
| Create, edit, preview, publish own publisher's promotions              | No (support access is post-MVP) | Yes, own publisher only | No         | No                   |
| Set a promotion's visibility (Subscribers only / Public)               | No                              | Yes, own publisher only | No         | No                   |
| See own publisher's audience                                           | Audited                         | Aggregate counts only   | No         | No                   |
| Browse brands; read public promotions                                  | Yes                             | Yes                     | Yes        | Yes                  |
| Follow / unfollow publishers; read, favorite, archive, delete, restore | As subscriber                   | As subscriber           | Yes        | No (sign up first)   |
| Compose / reply / forward                                              | No                              | No                      | No         | No                   |

Brand admins and Moderators of both kinds came later: see [Phase 8](#phase-8--full-moderation-and-admin) and [Phase 9](#phase-9--publisher-growth-and-insight).

Authorization rules:

1. Clerk establishes identity; Convex tables (`platformRoles`, `publisherMemberships`) establish permissions. Never trust a role claim from the client.
2. Every Convex query, mutation and action calls a helper from `convex/lib/auth.ts`. UI checks and App Router route groups are advisory only.
3. Every designer resource is scoped to a `publisherId` validated against membership — never accepted from the client as-is.
4. Inbox data is readable only by the owning subscriber. A delivery's content is resolved from the delivery record, never from a client-supplied revision or artifact ID.
5. SuperAdmin actions write an audit event.
6. Functions anyone may call signed out are marked `// auth: public` with the reason (`convex/lib/auth.test.ts` enforces the marker). The brand queries among them return only approved publishers and, of those, only promotions that are public, active (not removed) and actually sent (no drafts, test sends or scheduled sends that haven't started), at their current revision's stored sanitized artifact. They return no follower counts or subscriber data, and resolve content from the promotion on the server, never from a client-supplied revision or artifact ID. Anything else, including a guessed ID, reads as not found.

## How this differs from the starter plan

| Starter plan                                     | Unicorn Email                                                                                                                                                                                                                             |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postgres + Drizzle, migrations                   | Convex schema (`convex/schema.ts`), indexes instead of SQL constraints                                                                                                                                                                    |
| "Select auth provider"                           | Clerk via `@clerk/nextjs`; Convex trusts Clerk JWTs (`convex/auth.config.ts`, JWT template `convex`)                                                                                                                                      |
| Server Actions / `lib/server/*` services         | Convex queries/mutations/actions; every function calls a shared auth helper                                                                                                                                                               |
| Roles from provider claims                       | Clerk = identity. Roles and publisher memberships live in Convex tables                                                                                                                                                                   |
| Monorepo, `workers/delivery`, `workers/compile`  | Single package. Convex scheduler does fan-out; a Convex action compiles Tailwind, and sanitizing runs where artifacts are stored                                                                                                          |
| Unique DB constraint for idempotent delivery     | Mutation checks `by_campaign_subscriber` index before insert (Convex mutations are serializable transactions)                                                                                                                             |
| Dedicated cookieless content origin from day one | MVP: sanitized artifact rendered in a sandboxed `srcdoc` iframe (no `allow-scripts`, no `allow-same-origin`, opaque origin) + CSP meta. Separate origin via Convex HTTP actions (`*.convex.site`) is a hardening task, recorded in an ADR |
| Cursor pagination, optional real-time            | Convex paginated queries; real-time comes free                                                                                                                                                                                            |
| Full SuperAdmin suite                            | Light admin: approve/suspend publisher, take down promotion, audit log                                                                                                                                                                    |
| No design phase                                  | Phase 1 is a full clickable prototype, signed off before any backend work                                                                                                                                                                 |

Carried over unchanged and non-negotiable: receive-only (no compose/reply/forward), delivery only to subscribers with an active opt-in, immutable publication revisions, one revision rendered in both views, designer HTML/CSS treated as untrusted, tenant isolation per publisher.

## Trust model

Designer-supplied HTML/CSS is untrusted. A malicious designer could attempt credential theft, phishing overlays, tracking, cross-user data access or resource abuse.

- **Sanitize on the server** with an explicit allowlist of tags, attributes and protocols. Remove `<script>`, event-handler attributes, `javascript:` URLs, forms and inputs, nested iframes, external embeds, unsafe SVG, CSS `@import` and remote fonts. Links are `https:` only.
- **Render only the sanitized artifact**, in the shared `PromotionFrame`: `<iframe sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc>` — no `allow-scripts`, no `allow-same-origin` — with a restrictive CSP `<meta>` inside the document and a meaningful `title` on the iframe. The two popup flags only let a clicked link open in a new tab ([ADR-002](adr/002-content-trust-boundary.md)). Preview and reader share this one component.
- **Never put privileged data in the artifact** or its URL. Artifacts are identical for every recipient.
- **Enforce limits:** source size, asset size and type, artifact size, compile time, publish rate.
- **Published revisions are immutable.** Edits create new revisions; deliveries pin the revision sent. A publisher can update its latest send without sending it again: that publishes another revision, through the same checks and review, which the send's deliveries then show in place of the one they pin. The pinned revision is kept.
- Moving artifacts to a separate cookieless origin is Phase 7 and a prerequisite for any scripted content (Phase 11).

## Consent and privacy

- Deliver only to subscribers with an active opt-in to that publisher; store consent timestamp, source and revocation timestamp. Re-check at fan-out time.
- Unfollow blocks future deliveries; existing messages stay unless the subscriber hides them or moderation removes them.
- Publisher identity is always visible. No third-party tracking pixels in promotions.
- Designers see aggregate audience numbers, never individual subscribers.
- Account deletion and data export are part of launch hardening (Phase 6).

## Design gate (applies to all UI work)

No screen or screen group is implemented in the app until the product owner has chosen its direction from **three designs built with React and shadcn/ui**, each grounded in Mobbin research.

1. **Research.** The agent searches the Mobbin MCP (screens and flows) for the screen group.
2. **Build three options.** The agent builds exactly three distinct designs as React components in `designs/<nn-screen-group>/option-{1,2,3}.tsx`, starting from a [shadcn/ui block](https://ui.shadcn.com/blocks) where one fits, and using the app's own shadcn/ui components, theme and realistic mock content, so they are as close to the real app as possible. They are viewed at `/design/<group>/<option>` with `vp run dev`.
3. **Cite Mobbin.** Every option names the Mobbin screens it draws on (app name, Mobbin URL, and what was taken from each) in a comment at the top of the file and in `designs/registry.ts`. An option with no Mobbin reference is not valid.
4. **Pick.** The owner picks one option, or a mix (for example "option 1 with the sidebar of option 3"). A mix is built as `chosen.tsx`.
5. **Log.** The three options, their Mobbin references, the pick and the reason are recorded in [`docs/design/references.md`](design/references.md).
6. **Build.** Only then is the screen built into the prototype and, later, the app.

Every design issue lists this as its first acceptance criterion. Mobbin screenshots are research input and are not committed to the repo.

## Phase 1 — Design (prototype in `app/design/`)

Goal: every MVP screen exists as a real, responsive, clickable React page on mock data, so implementation later is wiring, not designing.

**Structure**

```text
docs/design/
  references.md        # per screen group: the 3 options, their Mobbin references, the pick
  DESIGN.md            # what we use from shadcn/ui/Tailwind, usage rules, component inventory
designs/               # all design work, in React + shadcn/ui (not imported by the app)
  registry.ts          # every group and option, with Mobbin references
  mock/                # typed mock publishers, promotions, deliveries, sample promo
  <nn-screen-group>/   # option-1.tsx, option-2.tsx, option-3.tsx, chosen.tsx
components/
  ui/                  # shadcn/ui primitives
app/design/     # viewer only: index at /design, each design at /design/<group>/<option>
```

Reuse what exists: `components.json` (shadcn/ui registry, `@/components/ui`), `app/globals.css` for tokens, `lib/utils.ts`, `class-variance-authority`, `lucide-react`, and Storybook (`@storybook/nextjs-vite` with the a11y and themes addons, `vp run storybook`) for component-level review.

Every task from 5 to 8 passes the design gate above per screen group before anything is built.

**Tasks**

1. **Overall direction (3 options)** — three React + shadcn/ui options, each grounded in Mobbin references, showing directions for the app as a whole (e.g. dense mail-client, editorial/magazine, minimal reader). The pick sets the tone for everything after.
2. **Design foundations** — no custom tokens: use the shadcn/ui `neutral` theme already in `theme.css` and Tailwind's default type and spacing scales as-is. Write a short `DESIGN.md` recording that decision, the usage rules (semantic color classes, accent colors, motion) and the chosen direction.
3. **Install shadcn/ui primitives** — sidebar, resizable, scroll-area, button, badge, avatar, input, tabs, dropdown-menu, dialog, sheet, tooltip, skeleton, sonner, table, select, switch, command, breadcrumb, separator. Decide whether the existing `atoms/button` is kept or replaced by the shadcn button (one button, not two).
4. **Mock data layer** — typed fixtures plus 4–6 sample promotions (plain CSS and Tailwind) rendered through `PromotionFrame`, the sandboxed `srcdoc` iframe component the real app will use.
5. **Subscriber screens** — inbox (sidebar + list + reading pane), unread / favorites / archive, immersive reader, mobile list → full-screen reader, search and publisher filter, subscriptions settings, discover/follow publisher, empty/loading/error states.
6. **Designer studio screens** — dashboard, templates list, editor (CodeMirror HTML/CSS tabs, Tailwind toggle, live preview with pane / immersive / tablet / mobile / custom width), prepublish checks panel, promotions list, audience + schedule + publish confirmation, campaign status.
7. **Admin screens** — publishers list with approve/suspend, promotion takedown, audit log.
8. **Auth and onboarding screens** — sign-in/up shells sized for Clerk components, persona choice, publisher application.
9. **Review pass** — keyboard walk-through, WCAG 2.2 AA contrast, 375 / 768 / 1280 / 1536 widths, dark mode, reduced motion; fix findings.
10. **Sign-off** — every screen marked approved on `/design`; `DESIGN.md` frozen; component inventory lists what Phase 2+ reuses.

**Exit criteria:** the product owner can click through all three personas end to end at `/design` on desktop and mobile; no screen needs a design decision during implementation.

## Phase 2 — Foundation: Clerk, Convex, guarded shells

- Add `convex`, `convex/react`, `@clerk/nextjs`; one Convex client created in the root layout; `ConvexProviderWithClerk` fed by the Clerk session token (JWT template `convex`).
- `convex/schema.ts`: `users`, `platformRoles`, `publishers`, `publisherMemberships`, `auditEvents`.
- `convex/lib/auth.ts`: `requireUser`, `requirePublisherMember(publisherId)`, `requireSuperAdmin` — used by every function; client checks are advisory only.
- User sync from Clerk (webhook → Convex HTTP action, with an `ensureUser` mutation fallback).
- Real route groups `(subscriber)`, `(designer)`, `(admin)` reusing Phase 1 layouts; persona-based landing redirect; `proxy.ts` Clerk handler.
- Seed script: one admin, two publishers with designers, two subscribers.
- CI: lint, type checks (`vp check`), Vitest + `convex-test`, Playwright smoke.
- Spike (first task): confirm the `@clerk/nextjs` + `convex/react` auth handshake on current versions; write ADR-001 with the working pattern.

**Acceptance:** unauthenticated users can't reach private routes; a subscriber can't call studio/admin functions; designer of publisher A can't read publisher B.

## Phase 3 — Subscriber inbox on real data

- Tables: `subscriptions` (consent timestamp/source/revoked), `promotions`, `publicationRevisions`, `renderArtifacts`, `inboxDeliveries` (index `by_subscriber_received`, `by_campaign_subscriber`, search index on title/publisher).
- Queries/mutations: paginated list with folder + publisher filter, search, read delivery (revision derived from the delivery, never from client input), set read/favorite/archive/delete. Deleted promotions move to a Deleted folder, where they can be restored or, after a warning, deleted permanently.
- Wire Phase 1 inbox screens; `/inbox/[deliveryId]` and `/inbox/[deliveryId]/expand` share one renderer; preserve filter and scroll; mark read on reader entry.
- Follow/unfollow with consent record; unfollow stops future deliveries only.
- Seeded, hand-reviewed artifacts until the studio exists.

**Acceptance:** pane and immersive show the same revision; state survives reload; another subscriber's delivery ID returns not found; no compose/reply UI or function exists.

## Phase 4 — Designer studio and safe previews

- Tables: `templates`, `templateRevisions` (optimistic concurrency token), `assets` (Convex file storage, type/size checks).
- CodeMirror 6 editor, autosave, revision history, duplicate.
- Tailwind: compile in a browser Web Worker for live preview using Tailwind v4 `compile().build(candidates)` with a fixed project preset (no `@plugin`/`@config`); recompile at publish in a Convex action (Tailwind's compiler doesn't need Node) against the same pinned preset, cached by source hash, with input-size and time limits.
- Sanitizer (shared policy module, run where artifacts are stored and in the studio preview; see ADR-002): tag/attribute/protocol allowlist; strip scripts, event handlers, forms, nested iframes, `@import`, remote fonts; https-only links.
- Preview and reader use the same sandboxed `srcdoc` iframe component; ADR-002 (written in Phase 1) covers the sandbox flags; extend it with the sanitizer boundary and the path to a separate content origin.
- Prepublish checks: links, alt text, disallowed elements, payload size.

**Acceptance:** pasted Tailwind utilities render though absent from the app build; the security regression suite (`<script>`, `onerror`, `javascript:`, nested iframe, form, CSS `@import`, oversized input) passes; save/restore works; cross-publisher edit is denied.

## Phase 5 — Publish and delivery

- Tables: `campaigns` (status, schedule, idempotency key), `deliveryJobs`.
- Publish mutation freezes an immutable revision + artifact, then schedules fan-out.
- Fan-out: scheduled Convex mutations in bounded batches over active subscriptions (re-checked at execution time), checkpointed cursor, retry with backoff, insert guarded by `by_campaign_subscriber`.
- Audience preview shows aggregate eligible count only; send-to-test-inbox; pause/cancel; rate limit on publish.

**Acceptance:** opted-in subscriber gets exactly one delivery; unsubscribed gets none; job retry creates no duplicates; editing the draft doesn't change the published revision.

## Phase 6 — Light admin, hardening, launch

- Admin: approve/suspend publisher, take down promotion (hides deliveries, keeps records), audit log view; subscriber "report" action feeding a simple list.
- Hardening: rate limits and quotas, decision on separate content origin (ADR-002 follow-up), account deletion/export, a11y and cross-browser pass, error monitoring, deploy (Vercel adapter + Convex production deployment + Clerk production instance), rollback notes.
- Run the launch checklist below, after the public brand pages milestone.

## Public brand pages (before launch)

Anyone, signed in or not, can browse brands and read the emails a brand chose to make public. The milestone comes after Phase 6's admin work and before the launch checklist (#60). Tracked as epic #169; design group 12 (#161) is its design gate. It absorbs the public profiles and directory of #68, which keeps shareable follow links and the embeddable follow button.

- **Visibility.** Each promotion is **Subscribers only** (the default) or **Public**. It is chosen in the publish panel, defaulting to the promotion's current choice, and changeable later from the studio's promotions list. It is a promotion setting, not content: changing it creates no revision and changes no delivery. Existing promotions read as Subscribers only, so no migration is needed.
- **Brands replaces Discover.** A **Brands** item in the sidebar for everyone lists every approved brand with Discover's category filter and a search field (`/brands`). Signed in, each brand has Follow (the existing consent dialog); signed out, Sign up to follow, which comes back to the page. `/discover` redirects to `/brands`.
- **Brand page** (`/brands/[slug]`): the brand's details and its public emails, newest first, each at its current revision, the selected one rendered in `PromotionFrame`. Each email has a shareable URL (`/brands/[slug]/[promotionId]`) that works signed out, with metadata from the brand and the email's title.
- **Hidden entirely.** Subscribers-only, removed, draft, test-send and not-yet-started promotions never appear, and nothing hints they exist. Waiting and suspended publishers have no page. Followers still get every promotion in their inbox.
- **Same frame, same artifact.** Public pages render the stored sanitized artifact in the same `PromotionFrame` as the inbox ([ADR-002](adr/002-content-trust-boundary.md)). The UI says "Brands"; code keeps "publishers".

**Acceptance:** a signed-out visitor can browse brands and read every public email, and nothing else; a designer can make a promotion public when publishing and change it back later; anonymous queries are covered by `convex-test` cases for every hidden kind of content, and by e2e signed out and signed in.

## Post-MVP roadmap

Each post-MVP phase gets its own milestone and issues on the board (labelled `post-mvp`, status "Backlog"). Every phase that adds UI starts with a design task under `app/design/` using the design gate (three React + shadcn/ui options grounded in Mobbin), exactly like Phase 1. Order is a recommendation: 7–10 are independent of each other, 11 depends on 7, 12 is optional.

### Phase 7 — Content-origin hardening

- Serve artifacts from a separate cookieless origin (Convex HTTP actions on `*.convex.site` or a dedicated domain) with strict CSP and `frame-ancestors` limited to the app; short-lived signed artifact URLs derived from the authorized delivery.
- Replace `srcdoc` rendering behind a feature flag; keep `srcdoc` as fallback.
- External security review of sanitizer, CSP and sandbox.

**Acceptance:** regression suite passes on the new origin; no app cookies or tokens are ever sent to it; flag can roll back instantly. Prerequisite for Phase 11.

### Phase 8 — Full moderation and admin

- Moderation queue fed by subscriber reports and automated prepublish flags; optional `pending_review` gate for new publishers.
- Publisher verification workflow and verified badge; admin user management; audit log filters/export; step-up auth for privileged actions (Clerk reverification).
- Publisher-facing notices: rejection reasons, appeal.
- Moderators (design 38), so the work is shared. All of it is in the Moderator inbox at `/moderation`:
  - A **Brand Moderator** (`moderator` in `publisherMemberships`), with the owner and admins, answers minor reports about the brand's own promotions: closes the case, saying what was done, or sends it to Unicorn Email. They can also design and publish. They see the reason, how many and the day, never who reported it or their note.
  - A **Site Moderator** (`moderator` in `platformRoles`) decides reports, flagged promotions and held sends for every brand except those whose team they're on. Verification, suspensions, appeals and people stay with SuperAdmins, who give the role on Users.
  - Which reports go where, and when a case leaves its brand by itself: `convex/lib/reportRouting.ts`.

**Acceptance:** a reported promotion can be reviewed, taken down and appealed with a full audit trail; unverified publishers can't publish without review.

### Phase 9 — Publisher growth and insight

- Privacy-preserving analytics: delivered / opened / expanded / favorited / unfollowed as aggregates only, minimum-cohort threshold, no per-subscriber view.
- Shareable follow links and an embeddable follow button (public brand pages and the directory moved before launch, see [Public brand pages](#public-brand-pages-before-launch)).
- Teams: invite members, roles (`owner`, `publisher_admin`, `moderator`, `designer`), switch between publishers.
- Template gallery: starter templates, duplicate across promotions, reusable snippets.

**Acceptance:** analytics never expose an individual subscriber; a new user can go from a shared link to following a publisher in one flow; role changes are audited.

### Phase 10 — Subscriber experience upgrades

- Notifications: opt-in email digest and/or web push for new promotions (transactional email via Resend; promotion content itself is never emailed).
- Per-publisher preferences (mute, digest-only), custom folders/labels, saved searches, bulk actions, keyboard shortcuts and command palette.
- Installable PWA with offline reading of already-opened promotions.

**Acceptance:** notification preferences are per-publisher and honored; unsubscribing from notifications doesn't unfollow; offline reader shows cached promotions only.

### Phase 11 — Interactive component promotions

- Own threat model and ADR ([threat model](security/threat-model-interactive-promotions.md), [ADR-004](adr/004-interactive-promotions.md), accepted 2026-11-28): designers place approved components and never ship JavaScript; approved component/library registry pinned to reviewed versions.
- The registry built once in CI, with no per-promotion build; artifacts on a third origin separate from app and static content; sandboxed iframe with `allow-scripts` only; schema-validated `postMessage` bridge (height, navigation request, engagement event).
- Interactive preview in the studio, runtime diagnostics, reduced-motion and no-JS fallbacks; global kill switch.
- Dedicated penetration test and supply-chain review as hard release gates.

**Acceptance:** malicious component tests can't reach app cookies, parent DOM, private APIs, cross-user data or unrestricted network; disabling the tier leaves static promotions unaffected.

### Phase 12 — Monetization and scale (if pursued)

- Publisher plans and limits (subscribers, sends per month, team seats) via Clerk Billing or Stripe; usage metering.
- Scheduled recurring campaigns, audience segments based on declared preferences (not behavioral profiling), A/B subject tests on aggregate opens.
- Load testing at 100k+ deliveries per campaign; data retention and archival policy.

**Acceptance:** plan limits are enforced server-side; segments use only data subscribers explicitly provided.

## Key paths

- Docs: `docs/PLAN.md`, `docs/design/DESIGN.md`, `docs/design/references.md`, `docs/adr/`
- Phase 1: `designs/**`, `app/design/**`, `components/ui/**`
- Phase 2+: `convex/schema.ts`, `convex/auth.config.ts`, `convex/lib/auth.ts`, `proxy.ts`, `app/layout.tsx`, `next.config.ts`

## Testing strategy

- **Phase 1:** `vp run dev` and walk `/design` for all three personas at 375 / 768 / 1280 / 1536 widths in light and dark; `vp check` passes; Storybook a11y addon shows no violations on composite components.
- **Unit (Vitest + `convex-test`):** auth helpers, ownership predicates, inbox state transitions, revision immutability, sanitizer rules, eligibility, fan-out idempotency.
- **E2E (Playwright):** identities for one SuperAdmin, two unrelated designers, two subscribers. Core flow: create draft → preview → publish → follow → receive → open pane → expand → favorite → archive. Plus direct-access denial per persona, keyboard navigation, reduced motion, mobile viewport.
- **Security regression suite (CI):** injected `<script>`, `onerror`, `javascript:` links, nested iframe, form exfiltration, CSS `@import`, oversized HTML/CSS, cross-publisher edit, cross-subscriber delivery lookup, repeated publish.
- **Performance (Phase 5+):** 10k-delivery fan-out in batches, inbox pagination at large row counts, compile concurrency.

**Definition of done for every issue:** acceptance criteria met; tests added and passing; `vp check` and `vp test` clean; authorization and tenancy reviewed for any Convex function touched; docs updated.

## Launch checklist (end of Phase 6)

Results and evidence, from development only so far: [launch-checklist.md](launch-checklist.md).

- [x] Direct route and function access tested for every persona and publisher boundary.
- [x] Sanitized content cannot execute scripts or reach app credentials.
- [x] Opt-in is recorded and re-checked before each fan-out; unfollow blocks later deliveries.
- [x] Delivery retries cannot duplicate inbox entries.
- [x] A published revision renders identically in pane and immersive view apart from responsive adaptation.
- [ ] Keyboard, screen reader, mobile and reduced-motion experiences reviewed (WCAG 2.2 AA). Open: #188.
- [x] Admin can suspend a publisher and take down a promotion.
- [ ] Monitoring, backups, rollback and incident ownership documented. Open: #59.
- [x] No compose / reply / forward anywhere in UI or API.
- [x] Signed-out visitors reach only public content: the brands routes and nothing else, and anonymous functions return only approved publishers' public, active promotions.
- [x] Subscribers-only promotions never appear on public pages, including by a guessed or shared link.

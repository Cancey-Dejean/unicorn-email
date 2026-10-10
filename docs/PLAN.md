# Email Mark — Product & Implementation Plan

**Status:** Approved 2026-10-10 · **Stack:** SvelteKit, Svelte 5, TypeScript, Tailwind CSS v4, shadcn-svelte, Clerk, Convex · **Supersedes:** [starter plan](archive/promo-inbox-starter-plan.md)

> **Agent instructions:** This document is the source of truth. Work one phase at a time, one issue at a time. Do not mark an issue done until its acceptance criteria pass. If a technical decision must change, write an ADR in `docs/adr/` first. Never weaken tenant isolation, subscriber consent, or untrusted-content isolation. Never build UI in the app before the design gate (three Svelte + shadcn-svelte options grounded in Mobbin research, one picked) has been passed for that screen.

## Summary

Email Mark is a receive-only promotional inbox. Publishers author promotions in HTML, CSS and Tailwind v4 in a code-first studio; subscribers who have chosen to follow a publisher read those promotions in a familiar inbox, either in a reading pane or in an immersive full-screen view. It is a web-native product, not an SMTP/IMAP mail client: an "email" is an internal inbox delivery pointing at an immutable published web promotion.

Decisions locked for the MVP:

- **Auth:** Clerk (identity only) · **Backend:** Convex (data, files, scheduling, search)
- **UI:** shadcn-svelte on SvelteKit / Svelte 5 / Tailwind v4 · **Design research:** Mobbin MCP
- **Phase 1 is design:** live prototype routes under `src/routes/design/` with mock data, no auth or backend
- **MVP scope:** subscriber inbox + designer studio + publishing, with a light admin
- **Package manager:** pnpm
- **Tracking:** a GitHub milestone per phase, an issue per task, on the Email Mark Projects board

### Non-goals for the MVP

- No mailbox sync, IMAP, SMTP receiving, MX records, or Gmail/Outlook integration.
- No compose, reply, forward, or subscriber-to-publisher chat — in UI or API.
- No drag-and-drop WYSIWYG editor.
- No designer-authored JavaScript or Svelte execution (see Phase 11).
- No recommendation algorithm, ad exchange, or behavioral profiling.
- No HTML-email compatibility compiler; external email is for transactional notices only (Phase 10).

## Roles

| Capability                                                  | SuperAdmin                      | Designer                | Subscriber |
| ----------------------------------------------------------- | ------------------------------- | ----------------------- | ---------- |
| Approve / suspend publishers, take down promotions          | Yes, audited                    | No                      | No         |
| Create, edit, preview, publish own publisher's promotions   | No (support access is post-MVP) | Yes, own publisher only | No         |
| See own publisher's audience                                | Audited                         | Aggregate counts only   | No         |
| Follow / unfollow publishers; read, favorite, archive, hide | As subscriber                   | As subscriber           | Yes        |
| Compose / reply / forward                                   | No                              | No                      | No         |

Authorization rules:

1. Clerk establishes identity; Convex tables (`platformRoles`, `publisherMemberships`) establish permissions. Never trust a role claim from the client.
2. Every Convex query, mutation and action calls a helper from `convex/lib/auth.ts`. UI checks and SvelteKit route groups are advisory only.
3. Every designer resource is scoped to a `publisherId` validated against membership — never accepted from the client as-is.
4. Inbox data is readable only by the owning subscriber. A delivery's content is resolved from the delivery record, never from a client-supplied revision or artifact ID.
5. SuperAdmin actions write an audit event.

## How this differs from the starter plan

| Starter plan                                           | Email Mark                                                                                                                                                                                                                                |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postgres + Drizzle, migrations                         | Convex schema (`convex/schema.ts`), indexes instead of SQL constraints                                                                                                                                                                    |
| "Select auth provider"                                 | Clerk via `svelte-clerk`; Convex trusts Clerk JWTs (`convex/auth.config.ts`, JWT template `convex`)                                                                                                                                       |
| SvelteKit server actions / `src/lib/server/*` services | Convex queries/mutations/actions; every function calls a shared auth helper                                                                                                                                                               |
| Roles from provider claims                             | Clerk = identity. Roles and publisher memberships live in Convex tables                                                                                                                                                                   |
| Monorepo, `workers/delivery`, `workers/compile`        | Single package. Convex scheduler does fan-out; a Convex Node action does compile/sanitize                                                                                                                                                 |
| Unique DB constraint for idempotent delivery           | Mutation checks `by_campaign_subscriber` index before insert (Convex mutations are serializable transactions)                                                                                                                             |
| Dedicated cookieless content origin from day one       | MVP: sanitized artifact rendered in a sandboxed `srcdoc` iframe (no `allow-scripts`, no `allow-same-origin`, opaque origin) + CSP meta. Separate origin via Convex HTTP actions (`*.convex.site`) is a hardening task, recorded in an ADR |
| Cursor pagination, optional real-time                  | Convex paginated queries; real-time comes free                                                                                                                                                                                            |
| Full SuperAdmin suite                                  | Light admin: approve/suspend publisher, take down promotion, audit log                                                                                                                                                                    |
| No design phase                                        | Phase 1 is a full clickable prototype, signed off before any backend work                                                                                                                                                                 |

Carried over unchanged and non-negotiable: receive-only (no compose/reply/forward), delivery only to subscribers with an active opt-in, immutable publication revisions, one revision rendered in both views, designer HTML/CSS treated as untrusted, tenant isolation per publisher.

## Trust model

Designer-supplied HTML/CSS is untrusted. A malicious designer could attempt credential theft, phishing overlays, tracking, cross-user data access or resource abuse.

- **Sanitize on the server** with an explicit allowlist of tags, attributes and protocols. Remove `<script>`, event-handler attributes, `javascript:` URLs, forms and inputs, nested iframes, external embeds, unsafe SVG, CSS `@import` and remote fonts. Links are `https:` only.
- **Render only the sanitized artifact**, in the shared `PromotionFrame`: `<iframe sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc>` — no `allow-scripts`, no `allow-same-origin` — with a restrictive CSP `<meta>` inside the document and a meaningful `title` on the iframe. The two popup flags only let a clicked link open in a new tab ([ADR-002](adr/002-promotion-frame-sandbox.md)). Preview and reader share this one component.
- **Never put privileged data in the artifact** or its URL. Artifacts are identical for every recipient.
- **Enforce limits:** source size, asset size and type, artifact size, compile time, publish rate.
- **Published revisions are immutable.** Edits create new revisions; deliveries pin the revision sent.
- Moving artifacts to a separate cookieless origin is Phase 7 and a prerequisite for any scripted content (Phase 11).

## Consent and privacy

- Deliver only to subscribers with an active opt-in to that publisher; store consent timestamp, source and revocation timestamp. Re-check at fan-out time.
- Unfollow blocks future deliveries; existing messages stay unless the subscriber hides them or moderation removes them.
- Publisher identity is always visible. No third-party tracking pixels in promotions.
- Designers see aggregate audience numbers, never individual subscribers.
- Account deletion and data export are part of launch hardening (Phase 6).

## Design gate (applies to all UI work)

No screen or screen group is implemented in the app until the product owner has chosen its direction from **three designs built with Svelte and shadcn-svelte**, each grounded in Mobbin research.

1. **Research.** The agent searches the Mobbin MCP (screens and flows) for the screen group.
2. **Build three options.** The agent builds exactly three distinct designs as Svelte components in `designs/<nn-screen-group>/option-{1,2,3}.svelte`, starting from a [shadcn-svelte block](https://www.shadcn-svelte.com/blocks) where one fits, and using the app's own shadcn-svelte components, theme and realistic mock content, so they are as close to the real app as possible. They are viewed at `/design/<group>/<option>` with `pnpm dev`.
3. **Cite Mobbin.** Every option names the Mobbin screens it draws on (app name, Mobbin URL, and what was taken from each) in a comment at the top of the file and in `designs/registry.ts`. An option with no Mobbin reference is not valid.
4. **Pick.** The owner picks one option, or a mix (for example "option 1 with the sidebar of option 3"). A mix is built as `chosen.svelte`.
5. **Log.** The three options, their Mobbin references, the pick and the reason are recorded in [`docs/design/references.md`](design/references.md).
6. **Build.** Only then is the screen built into the prototype and, later, the app.

Every design issue lists this as its first acceptance criterion. Mobbin screenshots are research input and are not committed to the repo.

## Phase 1 — Design (prototype in `src/routes/design/`)

Goal: every MVP screen exists as a real, responsive, clickable Svelte page on mock data, so implementation later is wiring, not designing.

**Structure**

```text
docs/design/
  references.md        # per screen group: the 3 options, their Mobbin references, the pick
  DESIGN.md            # what we use from shadcn-svelte/Tailwind, usage rules, component inventory
designs/               # all design work, in Svelte + shadcn-svelte (not imported by the app)
  registry.ts          # every group and option, with Mobbin references
  mock/                # typed mock publishers, promotions, deliveries, sample promo
  <nn-screen-group>/   # option-1.svelte, option-2.svelte, option-3.svelte, chosen.svelte
src/lib/components/
  ui/                  # shadcn-svelte primitives
src/routes/design/     # viewer only: index at /design, each design at /design/<group>/<option>
```

Reuse what exists: `components.json` (shadcn-svelte registry, `$lib/components/ui`), `src/styles/theme.css` + `globals.css` for tokens, `src/lib/utils.ts`, `tailwind-variants`, `@lucide/svelte`, and the Storybook setup (a11y + themes addons) for component-level review.

Every task from 5 to 8 passes the design gate above per screen group before anything is built.

**Tasks**

1. **Overall direction (3 options)** — three Svelte + shadcn-svelte options, each grounded in Mobbin references, showing directions for the app as a whole (e.g. dense mail-client, editorial/magazine, minimal reader). The pick sets the tone for everything after.
2. **Design foundations** — no custom tokens: use the shadcn-svelte `neutral` theme already in `theme.css` and Tailwind's default type and spacing scales as-is. Write a short `DESIGN.md` recording that decision, the usage rules (semantic color classes, accent colors, motion) and the chosen direction.
3. **Install shadcn-svelte primitives** — sidebar, resizable, scroll-area, button, badge, avatar, input, tabs, dropdown-menu, dialog, sheet, tooltip, skeleton, sonner, table, select, switch, command, breadcrumb, separator. Decide whether the existing `atoms/button` is kept or replaced by the shadcn button (one button, not two).
4. **Mock data layer** — typed fixtures plus 4–6 sample promotions (plain CSS and Tailwind) rendered through `PromotionFrame`, the sandboxed `srcdoc` iframe component the real app will use.
5. **Subscriber screens** — inbox (sidebar + list + reading pane), unread / favorites / archive, immersive reader, mobile list → full-screen reader, search and publisher filter, subscriptions settings, discover/follow publisher, empty/loading/error states.
6. **Designer studio screens** — dashboard, templates list, editor (CodeMirror HTML/CSS tabs, Tailwind toggle, live preview with pane / immersive / tablet / mobile / custom width), prepublish checks panel, promotions list, audience + schedule + publish confirmation, campaign status.
7. **Admin screens** — publishers list with approve/suspend, promotion takedown, audit log.
8. **Auth and onboarding screens** — sign-in/up shells sized for Clerk components, persona choice, publisher application.
9. **Review pass** — keyboard walk-through, WCAG 2.2 AA contrast, 375 / 768 / 1280 / 1536 widths, dark mode, reduced motion; fix findings.
10. **Sign-off** — every screen marked approved on `/design`; `DESIGN.md` frozen; component inventory lists what Phase 2+ reuses.

**Exit criteria:** the product owner can click through all three personas end to end at `/design` on desktop and mobile; no screen needs a design decision during implementation.

## Phase 2 — Foundation: Clerk, Convex, guarded shells

- Add `convex`, `convex-svelte`, `svelte-clerk`; one Convex client created in the root layout; `setupAuth` fed by Clerk session token (JWT template `convex`).
- `convex/schema.ts`: `users`, `platformRoles`, `publishers`, `publisherMemberships`, `auditEvents`.
- `convex/lib/auth.ts`: `requireUser`, `requirePublisherMember(publisherId)`, `requireSuperAdmin` — used by every function; client checks are advisory only.
- User sync from Clerk (webhook → Convex HTTP action, with an `ensureUser` mutation fallback).
- Real route groups `(subscriber)`, `(designer)`, `(admin)` reusing Phase 1 layouts; persona-based landing redirect; `hooks.server.ts` Clerk handler.
- Seed script: one admin, two publishers with designers, two subscribers.
- CI: lint, `svelte-check`, Vitest + `convex-test`, Playwright smoke.
- Spike (first task): confirm the `svelte-clerk` + `convex-svelte` auth handshake on current versions; write ADR-001 with the working pattern.

**Acceptance:** unauthenticated users can't reach private routes; a subscriber can't call studio/admin functions; designer of publisher A can't read publisher B.

## Phase 3 — Subscriber inbox on real data

- Tables: `subscriptions` (consent timestamp/source/revoked), `promotions`, `publicationRevisions`, `renderArtifacts`, `inboxDeliveries` (index `by_subscriber_received`, `by_campaign_subscriber`, search index on title/publisher).
- Queries/mutations: paginated list with folder + publisher filter, search, read delivery (revision derived from the delivery, never from client input), set read/favorite/archive/hide.
- Wire Phase 1 inbox screens; `/inbox/[deliveryId]` and `/inbox/[deliveryId]/expand` share one renderer; preserve filter and scroll; mark read on reader entry.
- Follow/unfollow with consent record; unfollow stops future deliveries only.
- Seeded, hand-reviewed artifacts until the studio exists.

**Acceptance:** pane and immersive show the same revision; state survives reload; another subscriber's delivery ID returns not found; no compose/reply UI or function exists.

## Phase 4 — Designer studio and safe previews

- Tables: `templates`, `templateRevisions` (optimistic concurrency token), `assets` (Convex file storage, type/size checks).
- CodeMirror 6 editor, autosave, revision history, duplicate.
- Tailwind: compile in a browser Web Worker for live preview using Tailwind v4 `compile().build(candidates)` with a fixed project preset (no `@plugin`/`@config`); recompile in a pinned Convex Node action at publish, cached by source hash, with input-size and time limits.
- Sanitizer (Convex Node action, shared policy module): tag/attribute/protocol allowlist; strip scripts, event handlers, forms, nested iframes, `@import`, remote fonts; https-only links.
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
- Run the launch checklist below.

## Post-MVP roadmap

Each post-MVP phase gets its own milestone and issues on the board (labelled `post-mvp`, status "Backlog"). Every phase that adds UI starts with a design task under `src/routes/design/` using the design gate (three Svelte + shadcn-svelte options grounded in Mobbin), exactly like Phase 1. Order is a recommendation: 7–10 are independent of each other, 11 depends on 7, 12 is optional.

### Phase 7 — Content-origin hardening

- Serve artifacts from a separate cookieless origin (Convex HTTP actions on `*.convex.site` or a dedicated domain) with strict CSP and `frame-ancestors` limited to the app; short-lived signed artifact URLs derived from the authorized delivery.
- Replace `srcdoc` rendering behind a feature flag; keep `srcdoc` as fallback.
- External security review of sanitizer, CSP and sandbox.

**Acceptance:** regression suite passes on the new origin; no app cookies or tokens are ever sent to it; flag can roll back instantly. Prerequisite for Phase 11.

### Phase 8 — Full moderation and admin

- Moderation queue fed by subscriber reports and automated prepublish flags; optional `pending_review` gate for new publishers.
- Publisher verification workflow and verified badge; admin user management; audit log filters/export; step-up auth for privileged actions (Clerk reverification).
- Publisher-facing notices: rejection reasons, appeal.

**Acceptance:** a reported promotion can be reviewed, taken down and appealed with a full audit trail; unverified publishers can't publish without review.

### Phase 9 — Publisher growth and insight

- Privacy-preserving analytics: delivered / opened / expanded / favorited / unfollowed as aggregates only, minimum-cohort threshold, no per-subscriber view.
- Public publisher profile pages and a discover directory with categories and search; shareable follow links and an embeddable follow button.
- Teams: invite members, roles (`owner`, `publisher_admin`, `designer`), switch between publishers.
- Template gallery: starter templates, duplicate across promotions, reusable snippets.

**Acceptance:** analytics never expose an individual subscriber; a new user can go from a shared link to following a publisher in one flow; role changes are audited.

### Phase 10 — Subscriber experience upgrades

- Notifications: opt-in email digest and/or web push for new promotions (transactional email via Resend; promotion content itself is never emailed).
- Per-publisher preferences (mute, digest-only), custom folders/labels, saved searches, bulk actions, keyboard shortcuts and command palette.
- Installable PWA with offline reading of already-opened promotions.

**Acceptance:** notification preferences are per-publisher and honored; unsubscribing from notifications doesn't unfollow; offline reader shows cached promotions only.

### Phase 11 — Interactive Svelte promotions

- Own threat model and ADR; approved component/library registry pinned to reviewed versions.
- Isolated, network-restricted ephemeral build; artifacts on a third origin separate from app and static content; sandboxed iframe with `allow-scripts` only; schema-validated `postMessage` bridge (height, navigation request, engagement event).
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
- Phase 1: `designs/**`, `src/routes/design/**`, `src/lib/components/ui/**`
- Phase 2+: `convex/schema.ts`, `convex/auth.config.ts`, `convex/lib/auth.ts`, `src/hooks.server.ts`, `src/routes/+layout.svelte`, `svelte.config.js`

## Testing strategy

- **Phase 1:** `pnpm dev` and walk `/design` for all three personas at 375 / 768 / 1280 / 1536 widths in light and dark; `pnpm check` and `pnpm lint` pass; Storybook a11y addon shows no violations on composite components.
- **Unit (Vitest + `convex-test`):** auth helpers, ownership predicates, inbox state transitions, revision immutability, sanitizer rules, eligibility, fan-out idempotency.
- **E2E (Playwright):** identities for one SuperAdmin, two unrelated designers, two subscribers. Core flow: create draft → preview → publish → follow → receive → open pane → expand → favorite → archive. Plus direct-access denial per persona, keyboard navigation, reduced motion, mobile viewport.
- **Security regression suite (CI):** injected `<script>`, `onerror`, `javascript:` links, nested iframe, form exfiltration, CSS `@import`, oversized HTML/CSS, cross-publisher edit, cross-subscriber delivery lookup, repeated publish.
- **Performance (Phase 5+):** 10k-delivery fan-out in batches, inbox pagination at large row counts, compile concurrency.

**Definition of done for every issue:** acceptance criteria met; tests added and passing; `pnpm check` and `pnpm lint` clean; authorization and tenancy reviewed for any Convex function touched; docs updated.

## Launch checklist (end of Phase 6)

- [ ] Direct route and function access tested for every persona and publisher boundary.
- [ ] Sanitized content cannot execute scripts or reach app credentials.
- [ ] Opt-in is recorded and re-checked before each fan-out; unfollow blocks later deliveries.
- [ ] Delivery retries cannot duplicate inbox entries.
- [ ] A published revision renders identically in pane and immersive view apart from responsive adaptation.
- [ ] Keyboard, screen reader, mobile and reduced-motion experiences reviewed (WCAG 2.2 AA).
- [ ] Admin can suspend a publisher and take down a promotion.
- [ ] Monitoring, backups, rollback and incident ownership documented.
- [ ] No compose / reply / forward anywhere in UI or API.

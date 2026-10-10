# Promo Inbox — Agent-Ready Product & Engineering Implementation Plan

**Version:** 1.0  
**Updated:** October 10, 2026  
**Status:** Implementation blueprint  
**Primary stack:** SvelteKit, Svelte 5, TypeScript, Tailwind CSS v4, PostgreSQL, Drizzle ORM  
**Primary goal:** A receive-only promotional inbox where publishers create modern, responsive, optionally interactive web experiences and subscribers read them in either an inbox pane or an immersive view.

> **Agent instructions:** Treat this document as the source of truth for the MVP. Execute one milestone at a time, maintain a changelog, run the specified checks, and do not mark a task complete without passing its acceptance criteria. If a technical decision must change, write an ADR (architecture decision record) before implementing it. Never silently weaken tenant isolation, subscriber consent, or untrusted-code isolation.

---

## 1. Executive Summary

Build a web-native promotional publishing and inbox application, **not** a conventional SMTP/IMAP email client. Designers create promotional content using HTML, vanilla CSS, and Tailwind CSS v4 in a code-first editor. Subscribers sign in to a familiar, receive-only inbox with folders, reading status, favorites, archive, and subscriptions. Every published promotion supports **two presentations of the same immutable content revision**: (1) a standard reading pane and (2) an immersive full-screen view. The platform does **not** support compose, reply, or forward.

The MVP uses **safe declarative HTML/CSS** promotions rendered on a separate, restricted origin. Later, an optional interactive tier allows approved, isolated Svelte experiences. This is deliberately a phased boundary: never equate compiling user-submitted Svelte code with making it safe.

### Product positioning

**A modern inbox for interactive promotional experiences.** Designers publish responsive experiences with modern web technology; subscribers read promotions from publishers they have chosen to follow, without the constraints of legacy email rendering engines.

### Explicit non-goals for MVP

- No traditional mailbox sync, IMAP, SMTP receiving, MX records, or Gmail/Outlook integration.
- No composing, replying, forwarding, or subscriber-to-publisher chat.
- No drag-and-drop WYSIWYG editor.
- No arbitrary user-authored JavaScript or Svelte component execution in the MVP.
- No open marketplace or unrestricted external embed/scripts.
- No recommendation algorithm, advertising exchange, or behavioral profiling.
- No traditional HTML-email compatibility compiler; external email is limited to transactional notifications, if enabled.

---

## 2. Roles & Authorization

| Capability                               | SuperAdmin                                            | Designer                    | Subscriber |
| ---------------------------------------- | ----------------------------------------------------- | --------------------------- | ---------- |
| Manage platform users and publishers     | Yes                                                   | No                          | No         |
| Review/suspend publisher and promotion   | Yes                                                   | No                          | No         |
| Create/edit own publisher promotions     | Optional for support, audited                         | Yes, own workspace          | No         |
| Preview unpublished promotion            | Yes, authorized/audited                               | Yes, own workspace          | No         |
| Publish promotion                        | Override, audited                                     | Yes, subject to policies    | No         |
| Manage own publisher's subscribers       | Admin/audited                                         | Limited, scoped             | No         |
| View subscriber inbox                    | Only own subscriber persona; no routine impersonation | Only own subscriber persona | Yes        |
| Follow/unfollow publishers               | As subscriber                                         | As subscriber               | Yes        |
| Read, favorite, archive, hide promotions | As subscriber                                         | As subscriber               | Yes        |
| Compose/reply/forward                    | No                                                    | No                          | No         |

### Authorization policies

1. Auth provider establishes identity; **database/workspace membership establishes permissions**.
2. Check all permissions in server actions, endpoints, loaders, and background jobs. Client UI checks are advisory only.
3. Every designer resource is scoped to a `publisher_id`; never accept a client-supplied publisher ID without validating membership.
4. SuperAdmin actions require elevated permissions, audit logging, and ideally step-up authentication.
5. Subscriber records are accessible only to the owning subscriber (except tightly scoped aggregate publisher reports and audited support workflows).
6. Do not equate `Designer` with unlimited global access. Add `publisher_membership` and permissions to support future multiple publishers.
7. A user may have multiple personas; redirect according to the active persona and validated membership, never only by a mutable role claim.

### Route organization (illustrative SvelteKit)

```text
src/routes/
  (auth)/sign-in/
  (auth)/sign-up/
  (subscriber)/inbox/+page.svelte
  (subscriber)/inbox/[deliveryId]/+page.svelte
  (subscriber)/inbox/[deliveryId]/expand/+page.svelte
  (subscriber)/inbox/unread/+page.svelte
  (subscriber)/inbox/favorites/+page.svelte
  (subscriber)/inbox/archive/+page.svelte
  (subscriber)/settings/subscriptions/+page.svelte
  (designer)/studio/+page.svelte
  (designer)/studio/templates/+page.svelte
  (designer)/studio/templates/[templateId]/+page.svelte
  (designer)/studio/promotions/+page.svelte
  (designer)/studio/promotions/[promotionId]/+page.svelte
  (designer)/studio/promotions/[promotionId]/audience/+page.svelte
  (admin)/admin/+page.svelte
  (admin)/admin/publishers/+page.svelte
  (admin)/admin/moderation/+page.svelte
  api/...
```

SvelteKit route groups organize layouts but do **not** enforce authorization. Use server hooks, guarded layouts, and **per-resource server-side policy checks**.

---

## 3. Subscriber Experience

### Inbox behavior

- Landing route is `/inbox`; show latest received eligible promotions, newest first.
- Desktop: folder/navigation sidebar + message list + reading pane.
- Tablet: collapsible folder navigation + message list/reading pane.
- Mobile: message list opens full-screen reading view by default, with a clear back action.
- Messages show publisher identity, verified brand image, title/subject, preheader, received date, unread indicator, and optional thumbnail.
- Actions: mark read/unread, favorite/unfavorite, archive/unarchive, hide/delete-for-me, search, filter by publisher, subscription preferences.
- Inbox updates should use pagination/cursor loading; real-time updates are optional after MVP.
- No compose/reply/forward UI or API endpoints.
- Unfollow prevents **future** deliveries. Existing messages remain accessible unless the subscriber hides/deletes them or platform moderation removes content.
- Transactional notifications are opt-in/managed separately; they are not the promotional content rendering channel.

### Dual-view contract: one publication, two views

The same `publication_revision_id` is rendered in both locations:

- `/inbox/[deliveryId]` — docked pane on desktop; default focused reader on narrow screens.
- `/inbox/[deliveryId]/expand` — immersive reading view with browser-back and explicit **Back to Inbox** control.

**Invariant:** Opening either view resolves `deliveryId` to the signed-in subscriber and the same immutable publication revision. Never accept a publication URL as proof the user may read it.

**Transition details:** Preserve selected inbox filter, list scroll position, read status, and favorite state. Expand/collapse does not duplicate delivery records. Mark read on actual reader entry (not just list selection if auto-previewing). Offer accessible keyboard focus management and avoid unexpected page scroll.

### Responsive content contract

- Promotion canvas should fill the available iframe viewport width.
- Designers preview at both _viewport widths_ and _container widths_.
- Use container queries where appropriate, with progressive enhancement for unsupported capabilities.
- Respect `prefers-reduced-motion` and offer a platform-level reduce-motion setting.
- Large immersive designs must degrade gracefully within the narrower pane.
- The same content source is used; do not require designers to create two independent versions.

---

## 4. Designer Studio

### MVP editor features

1. **CodeMirror 6** editor for HTML and CSS, keyboard navigation, syntax highlighting, formatting, validation.
2. Tailwind CSS v4 enable/disable switch per template, alongside vanilla CSS.
3. Live preview in a sandboxed iframe; debounce expensive compilation and cancel stale requests.
4. Preview modes: inbox pane, immersive desktop, tablet, mobile, and custom width.
5. Draft save, duplicate, revision history, autosave with conflict detection.
6. Template metadata: name, subject/title, preheader, thumbnail, publisher, tags.
7. Asset uploads with size/type checks, media URL generation, and stable references.
8. Preview-as-subscriber and send-to-test-inbox (internal test delivery, only to authorized testers).
9. Audience picker only from subscribers with a valid active opt-in to the publisher.
10. Prepublish checks: links, missing alt attributes, accessibility warnings, disallowed elements, asset references, CSS size, payload size, scripts, iframes, remote imports, and policy checks.

### Publishing workflow

```text
Draft → Validate → Preview → Select Eligible Audience → Schedule/Publish
      → Create Immutable Revision → Queue Fan-out → Inbox Deliveries
      → Record Results + Audit Log
```

Model publication status explicitly: `draft`, `pending_review` (optional), `scheduled`, `publishing`, `published`, `paused`, `rejected`, `failed`.

Avoid mutating published artifacts in place. New edits create new revisions; delivery rows pin the published revision used at send time.

### Tailwind compilation

Tailwind classes pasted at runtime are not necessarily included in the application's build-time stylesheet. Use a dedicated server-side compiler worker with pinned dependencies, bounded input size, compilation time/memory limits, job queue, caching by source hash, and an output artifact containing generated CSS. Never run arbitrary build scripts or download packages specified by a designer. Provide compilation errors as structured, actionable feedback.

For the MVP, only compile a fixed supported subset/environment (HTML + stylesheet + project Tailwind preset). Avoid claiming unrestricted Tailwind plugin support.

---

## 5. Trust Model & Content Security (Critical)

**Threat model:** Designer-supplied HTML/CSS is untrusted. A malicious designer could attempt credential theft, iframe escape, phishing, cross-site data access, tracking, deceptive overlays, or denial of service. Interactive Svelte code is executable untrusted code and has a higher risk profile.

### MVP: static HTML/CSS tier

- Parse/sanitize HTML using an explicit allowlist of tags, attributes, protocols, and allowed custom data attributes.
- Remove `<script>`, event-handler attributes, JavaScript URLs, HTML forms or unauthorized input controls, nested iframes, external embeds, and unsafe SVG unless a narrowly reviewed policy allows them.
- Validate URLs (`https:` and optionally explicitly allowed `mailto:`) and block dangerous protocols, internal IP fetches, and redirects in any server-side retrieval.
- Apply CSS restrictions where needed, especially remote font/image fetching, `@import`, overlay/z-index tricks, and resource abuse; CSS sanitization is **not** sufficient on its own.
- Render on a distinct, cookieless origin such as `https://content.example.com` with restrictive CSP, `frame-ancestors` limited to the app origin, and a constrained `iframe sandbox` policy.
- Start the HTML/CSS iframe **without `allow-scripts`** and without `allow-same-origin` unless a documented, reviewed architecture demonstrates necessity.
- Keep authentication cookies, tokens, and private APIs off the content origin.
- Avoid embedding privileged data in iframe URLs or HTML. Use random, non-sensitive artifact identifiers and server authorization before serving subscriber-specific content.
- Enforce maximum source size, asset size, rendered artifact size, and rate limits.
- Add abuse reporting, publisher moderation, and content takedown controls.

### Future: interactive Svelte tier (not MVP)

Do not enable by default. Design an isolated build-and-run pipeline:

1. Allow only an approved Svelte runtime and vetted component/library registry, pinned to reviewed versions.
2. Build untrusted source in an ephemeral, heavily restricted environment with no secrets, no privileged network, CPU/memory/time quotas, and no arbitrary install scripts.
3. Serve built assets from an origin **separate from the application and the static content origin**, without authenticated cookies.
4. Render through a sandboxed iframe and strict CSP with narrow `connect-src`, `img-src`, `media-src`, and `frame-ancestors` policies.
5. Expose minimal, schema-validated `postMessage` events (e.g., height, navigation request, engagement event), validate source/origin, and never expose arbitrary app API access.
6. Audit supported APIs, block top-level navigation and popups unless explicitly user-triggered and approved, and provide reduced-motion fallbacks.
7. Security review and penetration test are hard gates before release.

**Do not promise that any npm package can run safely.** The product supports _approved capabilities_ under a controlled execution policy, not arbitrary public packages.

### Privacy and consent

- Only deliver promotions to subscribers with a current, auditable opt-in to that publisher.
- Store consent timestamp, source, version, and revocation timestamp.
- Provide unfollow and hide/report actions; make publisher identity obvious.
- Minimize tracking. Do not include stealth third-party tracking pixels in promotions.
- Support account deletion and data export policy requirements applicable to the deployment jurisdiction.
- Rate limit campaign publication and protect against accidental duplicate blasts.

---

## 6. Data Model (PostgreSQL + Drizzle)

These are suggested relational entities, not executable migration definitions.

### Identity and organizations

- `users`: `id`, `auth_provider_id` (unique), `email`, `display_name`, `status`, `created_at`.
- `platform_roles`: `user_id`, `role` (`super_admin` etc.), `created_at`.
- `publishers`: `id`, `slug`, `name`, `brand_logo_asset_id`, `verification_status`, `status`, `created_at`.
- `publisher_memberships`: `publisher_id`, `user_id`, `role` (`owner`, `designer`, `publisher_admin`), `status`; unique `(publisher_id, user_id)`.
- `audit_events`: actor, action, target, metadata (redacted), timestamp, correlation ID.

### Content

- `assets`: `id`, `publisher_id`, `storage_key`, `mime_type`, `size_bytes`, `checksum`, `created_at`.
- `templates`: `id`, `publisher_id`, `name`, `current_draft_revision_id`, `created_by`, timestamps.
- `template_revisions`: `id`, `template_id`, `source_html`, `source_css`, `tailwind_enabled`, `compiler_version`, `source_hash`, timestamps.
- `promotions`: `id`, `publisher_id`, `title`, `preheader`, `status`, `created_by`, timestamps.
- `publication_revisions`: `id`, `promotion_id`, `template_revision_id`, `artifact_id`, `content_hash`, `published_at`, `created_by`.
- `render_artifacts`: `id`, `storage_key`, `integrity_hash`, `renderer_version`, `render_mode` (`static` / future `interactive`), `size_bytes`.
- `campaigns`: `id`, `promotion_id`, `publication_revision_id`, `audience_snapshot_id`, `status`, `scheduled_at`, `published_at`, `idempotency_key`.

### Subscribers and inbox

- `subscriptions`: `id`, `subscriber_user_id`, `publisher_id`, `status`, `consented_at`, `consent_source`, `revoked_at`; unique `(subscriber_user_id, publisher_id)`.
- `audience_snapshots`: `id`, `campaign_id`, `eligibility_policy_version`, `created_at`.
- `inbox_deliveries`: `id`, `subscriber_user_id`, `publisher_id`, `campaign_id`, `publication_revision_id`, `received_at`, `read_at`, `archived_at`, `favorited_at`, `hidden_at`; unique `(campaign_id, subscriber_user_id)`.
- `delivery_jobs`: `id`, `campaign_id`, `status`, `cursor`, `attempt_count`, `last_error`, timestamps.
- `reports`: `id`, `reporter_user_id`, `publication_revision_id`, `reason`, `status`, timestamps.

### Important indexes/constraints

- Index `inbox_deliveries(subscriber_user_id, received_at DESC, id DESC)` for inbox cursor pagination.
- Index subscription lookup `(publisher_id, status, subscriber_user_id)`.
- Add foreign keys and tenant-aware indexes for all publisher-owned entities.
- Uniqueness on `(campaign_id, subscriber_user_id)` ensures idempotent delivery.
- Content revisions are append-only after publication.
- Consider database-level row security as defense in depth; application authorization remains required.

---

## 7. Internal APIs & Service Boundaries

Use SvelteKit server actions for ordinary CRUD and narrowly scoped API endpoints for compilation, preview artifacts, batch publication, and event capture.

**Suggested service modules:**

```text
src/lib/server/
  auth/          # session validation, access policies
  db/            # schema, migrations, repositories
  publishers/    # publisher memberships and status
  templates/     # draft/revision service
  compiler/      # compilation queue adapter / source hashing
  promotions/    # validation and immutable publication
  audiences/     # subscription eligibility and snapshots
  delivery/      # idempotent fan-out and scheduling
  inbox/         # subscriber-scoped reader service
  moderation/    # abuse checks and takedowns
  audit/         # action log
```

**Illustrative contract examples:**

| Operation          | Input                                                      | Required checks                                            | Result                           |
| ------------------ | ---------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------- |
| Save draft         | template ID, source, revision token                        | designer membership, ownership, input limits               | new revision/token               |
| Compile preview    | source hash, HTML/CSS, config                              | authenticated designer, rate limit, safe compiler          | isolated preview artifact/errors |
| Publish            | promotion ID, revision ID, audience scope, idempotency key | permission, validation, publisher status, eligible opt-ins | campaign ID/job status           |
| List inbox         | cursor, filter, search                                     | session subscriber identity                                | subscriber-scoped page           |
| Read delivery      | delivery ID                                                | delivery owner and visibility policy                       | metadata + authorized artifact   |
| Update inbox state | delivery ID, read/favorite/archive state                   | delivery owner                                             | updated state                    |
| Follow publisher   | publisher ID, consent metadata                             | user identity, active publisher                            | subscription                     |
| Unfollow           | publisher ID                                               | user identity                                              | revoked subscription             |

**Critical:** `GET /inbox/[deliveryId]` must not load an arbitrary `publication_revision_id` submitted by the client; derive it through the authorized delivery record.

---

## 8. Delivery and Scalability

1. Resolve audience from **active subscriptions at campaign execution time**, or take an explicitly documented opt-in-safe snapshot that revalidates revocations before fan-out.
2. Persist campaign and immutable publication revision before enqueuing jobs.
3. Fan out in bounded batches with retries, backoff, and checkpointing.
4. Use a database unique constraint and stable idempotency key to avoid duplicate inbox deliveries.
5. Cancel/suspend pending deliveries when a campaign or publisher is disabled.
6. Prefer server-side cursor pagination and appropriate indexes over loading an entire inbox.
7. Record operational metrics (queue lag, delivered count, failed count, compiler time, preview cache hit rate) without invasive user tracking.
8. For MVP, a managed job runner is fine; do not depend on long-running work inside a request handler.

**Launch performance targets (initial targets to validate with load testing):** first meaningful inbox content in ~2 seconds on a representative network; navigation response within ~300 ms at p95 for warm reads; no duplicate delivery when a job is retried; 100% enforcement of subscriber ownership checks.

---

## 9. Accessibility & Design System

- Build a token-based accessible Svelte component library for navigation, folders, list items, tabs, buttons, dialogs, menus, focus rings, and status badges.
- Inbox navigation usable with keyboard only; clear focus movement from list → pane → immersive → back.
- Unread state conveyed in text/accessible names, not just color.
- Announce loading and delivery updates appropriately; avoid noisy live regions.
- Support reduced motion, readable text scaling, sufficient contrast, semantic headings, and touch targets.
- Validate designer source for alt text and obvious contrast issues; automated checks do not replace human review.
- Promotion iframes must have meaningful `title` attributes and be keyboard navigable without traps.
- Target WCAG 2.2 AA for the host app and establish a publisher accessibility policy for submitted content.

---

## 10. Suggested Repository Structure

```text
promo-inbox/
  apps/
    web/                    # SvelteKit application
  packages/
    ui/                     # design tokens, reusable Svelte UI components
    contracts/              # shared TypeScript types + runtime schemas
    db/                     # Drizzle schema and migrations
    content-policy/         # sanitizers and validation policies
    compiler/               # isolated compilation protocol/workers
  workers/
    delivery/               # scheduled campaign fan-out
    compile/                # isolated compilation runner
  docs/
    adr/
    architecture/
    security/
    agents/
  tests/
    e2e/
    security/
  .github/workflows/
```

A smaller single-package repo is acceptable for the first vertical slice; avoid adding monorepo complexity before the interfaces justify it. If using a monorepo, keep server-only modules isolated from browser bundles.

---

## 11. Phased Implementation Roadmap

### Phase 0 — Product decisions and threat-model foundation

**Deliverables:** architecture diagram, permission matrix, route map, role/persona model, storage boundary specification, threat model, minimal design system.

**Tasks:**

- [ ] Decide project working name and owned app/content origins.
- [ ] Define advertiser/publisher onboarding and approval policy.
- [ ] Define consent rule: no delivery without publisher-specific opt-in.
- [ ] Select auth provider and verify SvelteKit support and session strategy.
- [ ] Select Postgres host, object storage, worker/queue, and deployment topology.
- [ ] Document supported HTML elements, CSS policy, and outbound URL policy.
- [ ] Write ADRs for static-renderer origin separation and interactive-tier deferral.

**Exit criteria:** a reviewer can explain exactly why submitted content cannot access subscriber sessions, and which server policies protect each route.

### Phase 1 — Foundation, identity, and role-based shells

**Deliverables:** running SvelteKit app, DB migrations, auth, guarded routes, empty Admin/Studio/Inbox shells, CI.

**Tasks:**

- [ ] Bootstrap SvelteKit + Svelte 5 + TypeScript + Tailwind v4.
- [ ] Configure ESLint, Prettier, Svelte type checks, unit tests, Playwright.
- [ ] Implement user synchronization from auth provider.
- [ ] Add publisher memberships, platform roles, and server authorization helpers.
- [ ] Build three distinct accessible layouts, with persona-based landing redirects.
- [ ] Seed test accounts for each role and two publishers.
- [ ] Add audit trail for admin privilege changes.

**Acceptance criteria:** subscribers cannot access Studio/Admin by navigating directly or calling endpoints; designers from publisher A cannot access publisher B; unauthenticated users cannot access private routes.

### Phase 2 — Subscriber inbox vertical slice

**Deliverables:** realistic read-only inbox with seeded promotions, dual presentation routes, and persisted message state.

**Tasks:**

- [ ] Implement publisher and subscription entities.
- [ ] Implement delivery entity and subscriber-scoped queries.
- [ ] Build folder sidebar, list, filters, and accessible reader pane.
- [ ] Build immersive reader, browser-back, deep linking, and mobile behavior.
- [ ] Build read/unread, favorite, archive, hide, and search.
- [ ] Seed several static, reviewed HTML/CSS artifacts.
- [ ] Track selected row, scroll restoration, loading/empty/error states.

**Acceptance criteria:** opening a delivery in pane and immersive view shows the same publication artifact; state persists after reload; another subscriber's delivery ID returns unauthorized/not found; no compose/reply controls exist.

### Phase 3 — Designer code editor and safe previews

**Deliverables:** Designer Studio with HTML/CSS source editing, Tailwind compilation, safe iframe preview, draft/version persistence.

**Tasks:**

- [ ] Add templates and draft revisions with optimistic concurrency.
- [ ] Integrate CodeMirror HTML/CSS editor and validation errors.
- [ ] Implement runtime Tailwind compilation as a bounded job/service.
- [ ] Build sanitized artifact pipeline and cookieless isolated content origin.
- [ ] Add live preview with debouncing, cache-by-hash, and stale-job cancellation.
- [ ] Add preview presets: pane, immersive, desktop, tablet, mobile, custom.
- [ ] Implement asset uploads, stable URLs, and asset ownership checks.
- [ ] Implement prepublish accessibility/content warnings.

**Acceptance criteria:** pasted Tailwind utilities work even if absent from app build; malicious HTML/script/event handlers cannot execute; editor updates never access user tokens; saving/version restore works; the same content previews at narrow and wide container sizes.

### Phase 4 — Publish, audience eligibility, and delivery

**Deliverables:** end-to-end publish → eligible subscriptions → inbox delivery.

**Tasks:**

- [ ] Create promotions, immutable publication revisions, and campaigns.
- [ ] Implement follow/unfollow and record consent provenance.
- [ ] Build publisher audience preview with aggregate eligible counts.
- [ ] Implement validation/publish confirmation and optional approval gate.
- [ ] Implement idempotent delivery fan-out worker with retry/backoff.
- [ ] Implement campaign logs, failure handling, pause/suspend operations.
- [ ] Show new promotion in recipient inbox and assert nonrecipients do not see it.

**Acceptance criteria:** an opted-in subscriber receives one delivery; an unsubscribed person receives none; retrying campaign jobs creates no duplicates; published revision remains unchanged when source draft is edited.

### Phase 5 — Admin, moderation, observability, hardening

**Deliverables:** operating controls, abuse handling, security tests, production readiness.

**Tasks:**

- [ ] Publisher approval/suspension and promotion takedown.
- [ ] Audit privileged actions and enforce least privilege.
- [ ] Add rate limits, payload quotas, abuse reporting, and storage retention.
- [ ] Add metrics, traces, alerts, backup/restore drills, privacy policies.
- [ ] Conduct security review of content origin, CSP, iframe sandbox, compiler worker, and URLs.
- [ ] Test accessibility, reduced motion, responsiveness, and major browsers.
- [ ] Establish incident response/runbook and deployment rollback.

**Acceptance criteria:** published malicious/abusive content can be taken down without database corruption; compiler failure cannot affect app availability; privacy, tenancy, and access-control tests pass; deployment is observable and reversible.

### Phase 6 — Optional interactive Svelte promotions (post-MVP)

**Prerequisites:** separate threat model, security review, approved component registry, isolated build/hosting, a documented allowed capability model.

**Tasks:**

- [ ] Design versioned schema for interactive promotion manifests.
- [ ] Create approved libraries/components and a reproducible pinned build.
- [ ] Implement network-restricted ephemeral build execution.
- [ ] Host artifacts at a separate cookieless interactive origin.
- [ ] Implement restrictive sandbox/CSP, validated `postMessage` API, and strict navigation controls.
- [ ] Add interactive preview, runtime diagnostics, reduced-motion and no-JS fallbacks.
- [ ] Run dedicated penetration tests and supply-chain review.

**Acceptance criteria:** malicious component tests cannot access app cookies, parent DOM, private APIs, cross-user data, or unrestricted network endpoints; renderer can be disabled globally without disrupting static promotions.

---

## 12. Testing Strategy

**Unit:** role policy helpers, ownership predicates, inbox state transitions, template revisions, sanitization rules, campaign eligibility, deduplication keys.

**Integration:** SvelteKit loaders/actions against a test DB; fan-out worker with retries; asset authorization; compiled preview artifact lifecycle; subscriptions revoked during fan-out.

**E2E (Playwright):** separate test identities for SuperAdmin, two unrelated Designers, two Subscribers; create draft → preview → publish → subscribe → receive → open pane → expand → favorite → archive; unauthorized resource access; keyboard navigation; reduced-motion mode; mobile viewport.

**Security regression cases:** injected `<script>`, `onerror`, `javascript:` links, nested iframe, form exfiltration, CSS external imports, SSRF attempts through URLs, huge HTML/CSS inputs, cross-publisher editing, cross-subscriber delivery lookup, repeated publish requests, malicious `postMessage` origin.

**Performance:** 10k+ delivery job simulation in batches, inbox pagination at large row counts, compile concurrency limits, preview interaction latency, failure recovery.

**Definition of Done for every task:** code committed; migration reversible where applicable; tests added and passing; types/lint pass; authorization and tenancy reviewed; docs updated; manual QA notes recorded.

---

## 13. Practical Agent Execution Protocol

Use short, reviewable vertical slices. For each step, the coding agent should:

1. Read the current milestone, relevant ADRs, schema, and existing code.
2. Write a mini-implementation plan (files, data changes, risks, test cases).
3. Implement only the scoped task, avoiding unrelated refactors.
4. Add tests including at least one unhappy-path/security test where appropriate.
5. Run type check, lint, tests, and relevant E2E flow.
6. Report what changed, verification output, residual risks, and next task.
7. Do not mark a milestone complete until all of its acceptance criteria pass.

### Copy/paste starting prompt for a coding agent

```text
You are the lead engineer for Promo Inbox, a SvelteKit/Svelte 5 receive-only
promotional inbox. Read docs/promo-inbox-agent-implementation-plan.md fully.
Implement Phase 1 only. Keep SuperAdmin, Designer, and Subscriber experiences
separate. Use server-side authorization, publisher-scoped access, and subscriber-
scoped inbox ownership. Never execute submitted HTML/JS within the authenticated
app origin. Interactive Svelte content is deferred until Phase 6.

Before coding, summarize your approach, assumptions, file changes, and tests.
Implement in small commits. Run checks. Report verified acceptance criteria,
remaining issues, and the next smallest task. Do not broaden scope silently.
```

### Example follow-on agent tickets

**T1: Server-side role guard** — Create session and publisher membership helpers; apply to Studio/Admin load/actions; E2E test cross-tenant denial.  
**T2: Inbox schema** — Add subscriptions, delivery table, indexes and migrations; write subscriber-only list/read/update repositories and ownership tests.  
**T3: Dual-view reader** — Implement `/inbox/[deliveryId]` and `/expand` sharing one renderer; preserve read/favorite state, keyboard focus, and back navigation.  
**T4: Code editor** — Add CodeMirror HTML/CSS tabs and revision persistence; validate input size; implement unsaved-change protection.  
**T5: Safe preview** — Implement sanitizer, isolated origin, CSP, iframe sandbox; run malicious markup regression cases.  
**T6: Tailwind compilation** — Compile arbitrary pasted utility class sets in bounded worker; hash/cache results; return useful errors.  
**T7: Publish fan-out** — Freeze revision, resolve current opt-ins, queue batches, idempotently populate inbox, verify unsubscribe race handling.

---

## 14. Key Decisions to Lock Before Coding

| Question                                     | Recommended MVP decision                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| What counts as an “email”?                   | An internal `inbox_delivery` pointing to a published web promotion; not SMTP.       |
| Default desktop reader?                      | Split inbox with reading pane.                                                      |
| Default mobile reader?                       | Full-screen focused reader, accessible back navigation.                             |
| Immersive view?                              | Always available; same immutable publication revision.                              |
| Who can send?                                | Approved publisher members with publish permission.                                 |
| Who receives?                                | Users with explicit active subscriptions to that publisher.                         |
| Can designers paste code?                    | Yes: HTML, CSS, Tailwind v4 in MVP.                                                 |
| Can designers run arbitrary Svelte/npm code? | No; approved isolated interactive tier is post-MVP.                                 |
| How are promotions secured?                  | Isolated cookieless content origin, sanitizer, CSP, sandbox, ownership checks.      |
| How are deliveries represented?              | Idempotent rows referencing a shared immutable artifact.                            |
| What is external email for?                  | Optional account/service alerts, not rendering primary promotions.                  |
| What makes the app different?                | Subscriber-controlled promotional inbox + modern web rendering + dual-view reading. |

---

## 15. Launch Readiness Checklist

- [ ] Direct route/API access is tested for every persona and publisher boundary.
- [ ] Static content cannot execute scripts or access app credentials.
- [ ] Promotion iframe uses separate origin, restrictive CSP, and sandbox policy.
- [ ] Opt-in is recorded and checked before each campaign fan-out.
- [ ] Unfollow works and blocks subsequent deliveries.
- [ ] Delivery retries cannot duplicate inbox entries.
- [ ] Immutable publication revisions render identically in pane and immersive view (except responsive adaptation).
- [ ] Keyboard, screen reader, mobile, and reduced-motion experiences are reviewed.
- [ ] Admin can suspend publisher/take down abusive content.
- [ ] Monitoring, backups, rollback, and incident ownership are documented.
- [ ] No compose/reply/forward feature is present anywhere in Subscriber UI or API.

---

## 16. North Star & Next Action

**North star:** A subscriber intentionally follows a publisher, receives a publication in a focused inbox, and opens a rich responsive promotion with one click—either in a familiar reading pane or a full-screen immersive experience. The publisher designed it with modern HTML/CSS/Tailwind, without legacy email tables.

**Next action:** Start with **Phase 0 and Phase 1**, but seed the Phase 2 inbox early to validate the central reading experience before building the full authoring pipeline. Do not attempt arbitrary Svelte execution before the trust boundary, moderation model, and isolation architecture are demonstrably secure.

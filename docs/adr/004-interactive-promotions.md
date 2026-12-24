# ADR-004: Interactive promotions from approved components

- **Status:** Accepted, 2026-11-28, after the product owner reviewed it and the [threat model](../security/threat-model-interactive-promotions.md) (issue #74).
  Amended 2026-11-29 for the temporary third origin and the inline bundle (issue #75).
  Amended 2026-11-30 for the studio's interactive preview and its two preview-only bridge messages (issue #77).
- **Context:** Phase 11 in [PLAN.md](../PLAN.md#phase-11--interactive-component-promotions); epics #74, #75, #76 and #77; builds on [ADR-002](002-content-trust-boundary.md)

## Context

Promotions today are static HTML and CSS, rendered in a frame that can't run code (ADR-002). Phase 11 adds interaction: carousels, countdowns, tabs, quizzes. That means scripts in the frame, which ADR-002 rules out until promotions are served from somewhere other than the app's page.

The plan left open what a designer may ship. On 2026-11-28 the owner chose **approved components only**: designers place components from a registry Unicorn Email reviews, and configure them with props. They never write JavaScript.

## Decision

### What a promotion is

An interactive promotion is a revision with three parts, stored together and immutable like any revision:

1. **HTML and CSS**, written by the designer and sanitized by the existing sanitizer, unchanged.
2. **A props manifest**: a JSON list of the components placed, each with its registry name, version and props. Each mounts in a slot in the HTML: an empty `<unicorn-slot>` element, which the sanitizer allows (with no attributes) only in interactive revisions. Slots are matched to manifest entries by order, so the runtime reads nothing from the markup but where the slots are.
3. **A static fallback**: an ordinary sanitized artifact, required before publishing. Readers see it when JavaScript is off, when the tier is off, or when a component is withdrawn.

`storeInteractiveArtifact`, beside `storeArtifact` in `convex/promotions.ts`, validates the manifest as it sanitizes the HTML: every component and version must be in the registry and not withdrawn, every prop must pass that component's schema, and the slot count must match. The two stay the only code that writes artifacts. A slot keeps no attributes and no content: the sanitizer strips both and reports them, and it keeps slots only for an interactive artifact, unwrapping them in a static one.

A revision keeps the two artifacts apart (issue 76). `artifactId` is always a static artifact, and for an interactive revision it is the fallback, so every view that doesn't show the interactive frame (the content origin, `srcdoc`, the studio's history, moderation's quick view) shows the fallback without knowing about the tier. The interactive artifact, with its manifest, is `interactiveArtifactId`, and only the interactive frame shows it. `publishRevision` refuses an interactive artifact as `artifactId` and a static one as `interactiveArtifactId`.

### The runtime

Before anything else, the runtime removes the WebRTC constructors, which CSP can't control (`lockdown.ts`; threat model T5). The frames server puts the stored manifest first in the document's `<head>`, as a `<script type="application/json">` with every `<` escaped. That element is data, so the CSP doesn't apply to it and it never runs. The runtime (`lib/interactive/runtime/`) reads exactly that element and where the `<body>`'s `<unicorn-slot>` elements are. It checks the manifest again with the same code `storeInteractiveArtifact` uses: there must be exactly one manifest, in `<head>`; every component must be in the registry, not withdrawn and shipped in the bundle; every prop must pass its schema; and there must be one component per slot. If any check fails it mounts nothing and marks the document `data-unicorn-runtime="refused"`. Otherwise each component mounts into its slot's own shadow root with frozen props, and a component that throws leaves only its own slot empty. In a document marked as a studio preview (`<meta name="unicorn-preview">`, first in `<head>`, put there only by the frames server's preview path), and only there, the runtime also draws an outline and the component's `name@version` over a slot on hover, in an overlay of its own whose shadow root designer CSS can't reach, and sends the two preview messages ("The bridge"). The click still reaches the component, so the designer can try it (`runtime/preview.ts`).

The shadow roots are `open`. Opening them weakens nothing, because no script but ours runs in the frame, and a lookup in the document never finds what is inside a shadow root, open or closed. It lets the browser tests see the components. The designer's CSS doesn't reach inside a component either, so it can't restyle one. Studio design (#77) needs to know that.

The runtime is tested in Chromium, Firefox and WebKit (`vp run test:interactive`, `e2e/interactive/`). The tests run the real frames document with its CSP and sandbox inside a parent page, with every request answered by the test, and build a test runtime from the same code with fixture components (`lib/interactive/registry.fixture.ts`, `runtime/fixtures.ts`). That test runtime is never shipped.

### The component registry

A component is code Unicorn Email writes or adopts. The registry is a typed file in the repo (`lib/interactive/registry.ts`, written in #76) with one entry per component version:

| Field             | What it holds                                                               |
| ----------------- | --------------------------------------------------------------------------- |
| `name`, `version` | Stable identifier, e.g. `carousel@1.2.0`. A manifest pins both              |
| `props`           | A schema with bounds on every list, string and number (threat model T8)     |
| `engagement`      | The fixed list of event names the component may report, e.g. `slide-viewed` |
| `fallback`        | How the component looks with no script, for the designer's guidance         |
| `motion`          | What changes under `prefers-reduced-motion`                                 |
| `libraries`       | Third-party packages it uses, by exact version and integrity hash           |
| `review`          | Who reviewed this version, when, and a link to the review                   |
| `withdrawn`       | Set to stop the component rendering anywhere (fallback instead)             |

Prop schemas (`convex/lib/interactive/props.ts`) are plain data: text, rich text, number, boolean, enum, datetime (ISO 8601 with its offset from UTC, e.g. `2026-12-01T23:59:00-05:00`, from 2020 to 2100), link (absolute `https:`), image (as the sanitizer allows in `src`), list and object. Every text and list has a maximum, every number a range, and none may exceed the ceilings in `propLimits`; CI fails on a registry entry that breaks this (`registryProblems`, run by the registry build). Props that name a field the schema doesn't are refused rather than dropped, so the designer is told. A manifest holds at most 20 components and 100,000 bytes.

The components so far:

| Component            | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `countdown@1.0.0`    | Tiles for days, hours, minutes and seconds counting down to `endsAt` (design 26, option 1). Props: `endsAt`, `label`, `endedText`, optional `units` (`seconds` or `minutes`) and `unitLabels`. Days drop off when none are left; the last hour takes the accent. `role="timer"` with a label in whole units, changed at most once a minute. Pauses off screen. Reports `ended` once when it ends while open. Styled with `--countdown-tile-bg`, `--countdown-tile-fg`, `--countdown-accent`, `--countdown-radius`, `--countdown-font` and the parts `heading`, `unit`, `value` (and `final` in the last hour), `label` and `ended`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `carousel@1.0.0`     | A row of cards the reader swipes or scrolls, the next one peeking in, with arrows beside the label above the row (design 27, option 2). Props: `label`, `slides` (2 to 10, each with `image`, `alt`, `title` and optional `caption`, `link` and `linkText`; without link text the title is the link), optional `aspect` (`landscape`, `square` or `portrait`) and `perView` (`one` or `two`). Never moves by itself; the arrows move one card, gliding or, with reduced motion, jumping. After the reader moves, a polite announcement says which card is current. A card's link is a button that sends `navigate`, never an `<a href>`, so the frame opens no tab itself. Reports `browsed` once on moving past the first card and `opened` when a link is opened. Styled with `--carousel-card-bg`, `--carousel-control-bg`, `--carousel-control-fg`, `--carousel-radius`, `--carousel-gap`, `--carousel-font` and the parts `heading`, `previous`, `next`, `slide`, `image`, `title`, `caption` and `link`.                                                                                                                                                                                                                                      |
| `accordion@1.0.0`    | Questions in separate rounded cards, each opening to show its answer; the open card takes a soft tint and its chevron turns (design 28, option 2). Props: optional `label`, `items` (2 to 12, each a `title` and a `body`, the first registry component with a `richText` prop: sanitized when stored, parsed in an inert template), optional `openFirst` and `allowMultiple` (several open at once by default). Native `<details>` and `<summary>`, so the keyboard and screen readers get a button with its expanded state; with a label, a region named by it. A link in an answer is a link like any in the promotion's HTML. Reports `expanded` once, the first time the reader opens an answer, never which. With reduced motion nothing animates. Styled with `--accordion-card-bg`, `--accordion-open-bg`, `--accordion-border`, `--accordion-radius`, `--accordion-gap`, `--accordion-font` and the parts `heading`, `item`, `summary`, `marker` and `body`.                                                                                                                                                                                                                                                                               |
| `tabs@1.0.0`         | Short panels sharing one space, one showing at a time, their names in one row over a hairline with a line under the chosen one that slides (design 30, option 1). Props: `label` (for screen readers, not shown) and `items` (2 to 8, each a `title` and a `body`, a `richText` prop as in the accordion). A tab list: the arrow keys, Home and End move between tabs and show each one, following the reading direction. Always as tall as its longest panel, so nothing below it moves. A row too long for the pane scrolls sideways and fades at whichever edge has more. Reports `switched` once, the first time the reader chooses another tab, never which. With reduced motion nothing animates. Styled with `--tabs-color`, `--tabs-active-color`, `--tabs-line`, `--tabs-indicator`, `--tabs-gap`, `--tabs-font` and the parts `list`, `tab`, `indicator` and `panel`.                                                                                                                                                                                                                                                                                                                                                                     |
| `quiz@1.0.0`         | A few multiple-choice questions, one at a time, that match the reader to one of a few results (design 31, option 1). Props: `title`, `questions` (1 to 6, each a `text` and 2 to 4 `answers`), `results` (2 to 4, each a `title`, `text`, `link`, `linkText` and optional `image` and `alt`) and optional `labels` for its own words in another language. Answers go by position: the first answer points to the first result. The result chosen most often wins, and in a tie the earliest answer decides. Answers are radio buttons; Next moves on and the next step takes focus. Always as tall as its tallest step, so nothing below it moves. A result’s link is a button that sends `navigate`, as in the carousel. Reports `started` with the first answer and `finished` with the first result, once each; answers and the result never leave the frame, and every result’s image is loaded, so no request shows which was reached. With reduced motion nothing animates. Styled with `--quiz-color`, `--quiz-muted`, `--quiz-line`, `--quiz-accent`, `--quiz-on-accent`, `--quiz-soft`, `--quiz-radius`, `--quiz-font` and the parts `heading`, `progress`, `question`, `answer`, `back`, `next`, `result`, `image`, `link` and `restart`. |
| `before-after@1.0.0` | Two images of the same thing in one frame, split by a line the reader drags (design 32, option 1). Props: `title`, `before` and `after` (each an `image`, `alt` and optional `label`), and optional `aspect` and `start`. Dragging anywhere on the image, or tapping, moves the line; an up or down swipe still scrolls the promotion. For the keyboard and screen readers it is a range input named by the title. Reports `compared` once, the first time the reader moves the line; how far never leaves the frame. It has no motion of its own. Styled with `--compare-color`, `--compare-accent`, `--compare-on-accent`, `--compare-radius`, `--compare-font` and the parts `heading`, `image`, `label`, `divider` and `handle`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

A designer styles a component from their own CSS through what crosses the shadow root: custom properties, which inherit from the slot, and `::part()`, e.g. `.sale unicorn-slot { --countdown-accent: #052e16; }` and `.sale unicorn-slot::part(value) { border: 1px solid; }`.

Rules for what may be in it:

- A component reads its configuration only from its props, never from markup. No component or library may read attributes or templates from the DOM (threat model T2).
- Text props are rendered as text. Rich text is its own prop type and goes through the sanitizer.
- No `eval`, `new Function`, string timers or computed `import()`. A lint step in the registry build enforces it.
- No libraries with a template language or markup-driven mode.
- No network, no storage, no forms, no password fields.
- Each library is pinned exactly, reviewed at that version, and updated only by a new review. Dependabot updates for registry libraries are ignored and handled by hand.

### One bundle, built in CI

The registry is compiled into one runtime bundle, in CI, from the lockfile, with no secrets in the job and no network once dependencies are installed (`scripts/build-interactive.ts`). Its SHA-256 is recorded in `lib/interactive/bundle.json`, and CI fails if a fresh build doesn't match it, if a registry library's version or integrity in the lockfile differs from its entry, or if the bundle contains `eval`, `new Function` or `import()`.

The third origin serves the bundle as the document's one inline script, never as a separate file, and the frame's CSP allows only that script by hash. A hash on an inline script works in every browser, where a hash for an external script doesn't yet.

There is no per-promotion build. Designer input is data the runtime reads, so no designer content ever reaches a compiler. This narrows epic #75: instead of an isolated build pipeline for designer code, it covers the registry's CI build and the third origin.

### The third origin

Interactive promotions are served from an origin that is neither the app's (`unicornemail.com`) nor the content origin's (`*.convex.site`), on **a site of its own**. A subdomain of the app's domain would receive Clerk's cookie, as ADR-002 explains. Sharing the content origin would put scripted documents on the same origin as static ones and uploaded images.

The goal is a separately registered domain. Until then (issue #270), decided by the owner on 2026-11-29, it is `unicorn-email-frames.vercel.app`: a second Vercel project, `unicorn-email-frames`, that serves only promotion frames and never the app. `vercel.app` is on the Public Suffix List, so browsers treat that address as a site of its own: it gets none of the app's cookies, as a registered domain wouldn't. The app's own `unicorn-email.vercel.app` wouldn't do, because it serves the app. What a registered domain adds is a name we own and a better reputation with corporate filters; behind a filter that blocks `*.vercel.app`, readers see the static fallback.

The project isn't connected to Git, so Vercel never builds it with the project's secrets. CI builds it offline and with no secrets, and a separate job, which holds only the Vercel token, deploys the result unchanged (`scripts/build-frames.ts`, `lib/interactive/frames/`). The frames server holds no secret either: for `GET /p/<artifact ID>?p=…&e=…&s=…` it passes the reader's link to the Convex site's `/interactive/` route, which checks the signature, the `interactivePromotions` flag and takedowns, and returns the sanitized content as JSON. The frames server builds the document around it with the runtime inlined. Links are signed with the content origin's secret but for a different purpose, so a link to one origin isn't accepted by the other.

It serves documents the way the content origin does (ADR-002, "What it serves"): signed, expiring links issued with the same checks as `inbox.contentLink` and `brands.contentLink`; a takedown answers `410`; `frame-ancestors` limited to the app; and a CSP header that repeats the sandbox. Its CSP:

```text
default-src 'none'; script-src 'sha256-<registry bundle>'; style-src 'unsafe-inline';
img-src <site URL>/assets/ data:; font-src data:; connect-src 'none'; form-action 'none';
base-uri 'none'; frame-ancestors <app origins>;
sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox
```

### The frame

`PromotionFrame` gets an interactive mode with `sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"` and a `src` on the third origin. Never `allow-same-origin`, and never `srcdoc` with scripts. A test fails if the string changes, as it does for the static sandbox.

How it is built (issue 76): `InteractivePromotionFrame` is that frame, separate from `PromotionFrame` so the static frame's sandbox is never touched. `PromotionView` chooses between them wherever a published promotion is shown (the reading pane, the immersive reader, brand pages and the admin promotion sheet; moderation's quick view stays static, as the threat model has it): the interactive frame when the `interactiveLink` query gives a link, and the static fallback in `PromotionFrame` otherwise, or once the frame has navigated itself away. The interactive frame is as tall as its content and scrolls in its container. `inbox.interactiveLink`, `brands.interactiveLink` and `admin.interactiveLink` make the same checks as the `contentLink` query beside each, and `signedInteractiveLink` (`convex/lib/interactiveLinks.ts`) issues the link to `FRAMES_ORIGIN`.

**Draft previews (issue 77).** The studio previews an interactive draft in the same frame, sandbox and CSP, on the third origin. A draft is never an artifact. `templates.preparePreview` runs `prepareInteractive` on it, exactly what `storeInteractiveArtifact` would store, and overwrites the template's one row in `interactivePreviews`; an unchanged draft writes nothing. That row isn't in `renderArtifacts`, so `publishRevision` can never be given it. `templates.interactivePreviewLink` is a live query for the publisher's members only. It issues a link that lasts five to ten minutes, signed for the `interactive-preview` purpose and naming the template and the row's version, to `FRAMES_ORIGIN/preview/…`. The `/interactive/preview/` route checks the signature, the flag (404 when off), that `FRAMES_ORIGIN` is set (404), that the version is still the latest (404) and that no component is withdrawn (410), and answers with `no-store`. The frames server serves previews only to `Sec-Fetch-Dest: iframe`, with `no-store`, and marks them as previews. When any of this is missing, the studio shows the HTML with empty slots and says why under the canvas. The studio's interactive tools show only while the `interactivePromotions` flag is on. The Reduced motion switch sends the frame reduced motion whatever the designer's setting (`InteractivePromotionFrame`'s `reducedMotion`); it can only add it, since components also follow the system's setting.

**Publishing (issue 77).** `campaigns.publish` and `campaigns.sendTest` run the checks again on the server, from the saved draft (`checkTemplate`), before anything is stored. For an interactive draft that is `interactivePrepublishChecks` (`convex/lib/interactive/publishChecks.ts`), the same pure functions the Publish panel shows: the usual HTML and CSS checks on the interactive HTML with its slots kept; Components, which blocks on the components panel's problems and on anything `prepareInteractive` would refuse; and Static version, which is required and has its HTML checked like any promotion's. Tailwind compiles once over both versions, so a class used only in the static version is kept. Publishing then stores the static version with `storeArtifact` as `artifactId` and the interactive version with `storeInteractiveArtifact` as `interactiveArtifactId`, on the revision and on a test send's revision alike. With the flag off, an interactive draft is refused (`NOT_AVAILABLE`); making it static again publishes it as before.

### The bridge

The frame and the app talk only through `postMessage`, with a schema checked on both sides and three message types:

| Type         | From          | Payload                                                            | What the app does                                      |
| ------------ | ------------- | ------------------------------------------------------------------ | ------------------------------------------------------ |
| `height`     | frame         | integer pixels                                                     | Sets the frame height, clamped and rate-limited        |
| `navigate`   | frame         | absolute `https:` URL                                              | Opens it in a new tab with `noopener` and `noreferrer` |
| `engagement` | frame         | an event name from the component's list                            | Records a count for that delivery, on the server       |
| `select`     | preview frame | an integer slot index, 0–19                                        | Opens that component in the studio's panel             |
| `status`     | preview frame | `mounted` with integer `mounted` and `failed` (0–20), or `refused` | Says under the canvas what the runtime did             |

The last two are preview-only (issue 77). Only a preview document sends them, and only the studio's host accepts them (`connectAppHost` with `preview`, which only the studio passes); every reader view drops them as it drops any unknown message. They carry no text, and the studio checks the index against the components placed.

The app sends the frame only what is the same for every reader: theme, reduced-motion preference and width.

A sandboxed frame without `allow-same-origin` reports its origin as `"null"`, so the app identifies a message by `event.source`, which must be the `contentWindow` of a frame it rendered. Anything else, any unknown type, extra field or out-of-range value is dropped without a reply.

Engagement is stored and reported like promotion reports: per-delivery idempotent counts, shown to publishers only as aggregates at or above `minimumCohort`.

How it is built (issue 76):

- **One schema** (`lib/interactive/bridge.ts`), used by the runtime and the app. A message is a plain object with exactly its type's fields plus `unicorn: 1`: `{ type: 'height', height }`, `{ type: 'navigate', url }`, `{ type: 'engagement', event }`, in previews `{ type: 'select', slot }` and `{ type: 'status', state, mounted?, failed? }` (`parsePreviewMessage`), and from the app `{ type: 'environment', theme, reducedMotion, width }`. The frame checks what it sends against the same schema, so it never sends what the app would drop.
- **The app's side** (`lib/interactive/app-host.ts`, used by `InteractivePromotionFrame`) accepts at most 30 heights, 1 navigation and 10 engagement events a second, and in the studio 10 selections and 2 statuses. Heights are clamped to 80–10,000 pixels. A navigation is opened only while the reader's click is still active (`navigator.userActivation`), so a promotion can't open tabs by itself. Each event name is passed on once per frame.
- **The target origin is `*`** both ways. The frame's origin is opaque, so `*` is the only target that reaches it, and the frame can't know which of the app's origins framed it. Nothing sent either way is particular to the reader; `frame-ancestors` keeps other sites from framing a promotion.
- **The frame navigating itself.** A script in the frame can navigate the frame to another page, which keeps the same `contentWindow` and so would pass the source check. The app counts the frame's loads, and after the first it stops listening and removes the frame. A message the new page sends before its own `load` event can still arrive, but it is one of the same three bounded types a component could send anyway.
- **Engagement on the server.** `inbox.engaged` takes a delivery and an event name. It counts the event only for the caller's own delivery of an interactive revision, only for an event one of that revision's components lists in the registry, once per delivery and event (`promotionEngagements`), and never for test sends. Publishers read the totals with `analytics.engagement`, where a count below `minimumCohort` is null and a send to fewer people shows nothing.

### Kill switches

- The `interactivePromotions` row in `featureFlags`, off by default. Off means every interactive promotion renders its static fallback in the static frame, for every open reader, without a deploy.
- `withdrawn` on a registry entry does the same for one component version.

How they work (issue 76): neither is checked only once. `signedInteractiveLink` issues no link while the flag is off, while any component in the manifest is withdrawn or missing from the registry, or for a revision with no interactive version, and the reader gets the static fallback. The link queries are live, so a reader with the promotion open switches to the fallback as soon as the flag changes, or as soon as the deploy that withdraws a component lands. A link already handed out stops working at the same moment: the `/interactive/` route answers `404` with the flag off and `410` for a withdrawn component, as it does for a promotion taken down, so a frame that reloads gets nothing. Withdrawing a version is a registry change and so a deploy; the flag needs none.

### Order of work

1. Owner review of this ADR and the threat model (#74).
2. #63, the external security review of the static boundary, done before the tier is on for anyone.
3. #75: the third origin and the registry's CI build.
4. #76: the runtime, the bridge, the first components, the malicious component tests and the kill switch.
5. #77: studio design (the design gate applies, design 29), interactive drafts, the components panel, draft previews, and publishing with its checks; then the penetration test ([brief](../security/penetration-test-brief.md)) and the supply-chain review ([record](../security/supply-chain-review.md)) as release gates.

## Consequences

- Designers get interaction only as far as the registry goes. A new kind of interaction is a new component, written and reviewed by us.
- Every component is our code and our responsibility, including the libraries it uses.
- Every interactive promotion needs a static fallback, so designers do a little more work, and readers without JavaScript still get the promotion.
- The third origin is a second Vercel project to deploy and monitor, and later a domain to buy (#270).
- Changing the sandbox, the CSP, the bridge's message types or the registry rules is a change to this decision and needs an update here and in the threat model.

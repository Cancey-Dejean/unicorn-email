# Penetration test of interactive promotions: brief

- **For:** the independent testers of issue [#77](https://github.com/Cancey-Dejean/unicorn-email/issues/77), a release gate for interactive promotions
- **Written:** 2026-11-30
- **Design records:** [ADR-004](../adr/004-interactive-promotions.md) and its [threat model](threat-model-interactive-promotions.md). For the static boundary underneath, [ADR-002](../adr/002-content-trust-boundary.md) and the [#63 review brief](external-review-brief.md)

## Why we want a test

Unicorn Email is a receive-only promotional inbox. Publishers write promotions in HTML and CSS, and subscribers read them in the app. Static promotions run no script. Interactive promotions let a designer place components we wrote (a countdown, a carousel, an accordion, tabs, a quiz, a before-and-after slider) and configure them with props. The frame they run in is given `allow-scripts`, so everything that kept static promotions harmless has to hold some other way.

**A designer never writes JavaScript.** They write HTML and CSS, choose components and fill in props. The only code in the frame is our runtime, built once in CI.

Our own evidence so far is the threat model and its malicious component tests. Interactive promotions stay off for everyone (the `interactivePromotions` flag) until this test finds no open critical findings.

## The attacker we care about

A designer, or someone who took over a designer's account, who controls everything their publisher's promotions contain: HTML, CSS, Tailwind, the components placed and every prop. Their goals, from most to least valuable:

1. The reader's session: the Clerk session cookie and the Convex auth token, held by the app's origin.
2. Other people's data: inboxes, follows, account details, the audit log.
3. Passing a promotion off as the app's own UI.
4. Tracking readers: who opened what, when and from where. Publishers may only ever see counts of ten or more.
5. Reaching another publisher's promotions.
6. Wearing out the reader's device.

A hostile website that frames our pages, or posts messages to the app pretending to be a promotion, is in scope too.

## What we want you to try to break

The claims below are what we believe holds. A way to break any of them is a finding. Each names its threat in the threat model (T1–T12), where the reasoning is.

### 1. Nothing a designer writes runs as script (T1, T2)

- Stored HTML and CSS go through the same sanitizer as static promotions (`convex/lib/sanitize/`). Rich-text props go through it too.
- Text props are rendered as text, never as markup. No component reads configuration from the designer's markup, scans the DOM for attributes or templates, or evaluates a string.
- The frame's CSP allows one script, the runtime, by its hash, with no `'unsafe-inline'` and no `'unsafe-eval'`.
- Every prop is checked against its component's schema when the artifact is stored, and again by the runtime, which refuses the whole manifest if anything is off.

Script gadgets in our three components and the runtime are the attacks we most want tried: props and markup that make our code do something it shouldn't.

### 2. Script in the frame can't reach the app (T1, T3)

- The sandbox is exactly `allow-scripts allow-popups allow-popups-to-escape-sandbox`. Never `allow-same-origin`, so the frame's origin is opaque, and it can't navigate the top window, open modals or go fullscreen.
- The frame loads from a third origin, `unicorn-email-frames.vercel.app`, a different site from the app and from the content origin (`*.convex.site`). Never `srcdoc`.
- The runtime keeps its state in module scope and mounts each component in a shadow root, so designer `id`s can't clobber what it reads.

### 3. Nothing leaves the frame (T5)

- CSP: `default-src 'none'`, `connect-src 'none'`, images only from our asset route and `data:`, `form-action 'none'`, `base-uri 'none'`.
- WebRTC is removed before anything mounts (`lib/interactive/runtime/lockdown.ts`).
- Known exception: WebKit doesn't check `<link rel="preload" as="fetch">` against `connect-src`. Designer markup can't contain `<link>`, so only our runtime could do this. It's in the threat model's residual risks. Another way to make a request from designer input would be a finding.

### 4. The bridge can't be forged or abused (T6)

`lib/interactive/bridge.ts` and `lib/interactive/app-host.ts`, used by `components/interactive-promotion-frame.tsx`.

- The app accepts messages only from the frame's own `contentWindow`, checked against a schema, and drops anything else without a reply.
- Readers' frames may send three types: `height` (clamped, rate-limited), `navigate` (an `https:` URL, opened in a new tab only during the reader's click, at most once a second) and `engagement` (an event name from the component's fixed list).
- Studio previews may also send `select` and `status`. Readers' hosts never accept them.
- A frame that navigates itself away is removed on its second load, and nothing more from it is accepted.

### 5. Links can't be forged, reused or widened (T6, T11, T12)

`convex/lib/interactiveLinks.ts`, `convex/lib/contentLinks.ts`, the `/interactive/` route in `convex/http.ts`, and the frames server in `lib/interactive/frames/`.

- A link is HMAC-signed for one purpose (`interactive` for readers, `interactive-preview` for the studio), one promotion or template, one artifact or draft version, and an expiry. A link for one purpose isn't accepted as the other.
- Readers get a link only for a promotion they could read in the app. Preview links go only to the publisher's members, last five to ten minutes, and stop working when the draft changes.
- The frames server serves documents only as frames (`Sec-Fetch-Dest: iframe`), with `frame-ancestors` limited to the app, and previews with `no-store`.

### 6. The kill switches work at every step (T11)

- With the flag off, no link is issued, open readers switch to the static version at once, and links already handed out answer `404`.
- A withdrawn component, or a promotion taken down, answers `410` the same way.
- Every interactive promotion has a static version, required before publishing. Readers without JavaScript, readers with the tier off and moderation's quick view see it.

### 7. Publishing stores only what was checked (issue 77)

`convex/campaigns.ts`, `convex/checks.ts`, `convex/lib/interactive/publishChecks.ts`, `convex/lib/interactive/prepare.ts`.

- Publishing and test sends check the saved draft again on the server. The interactive artifact is stored only through `storeInteractiveArtifact` and the static version only through `storeArtifact`, and a revision can't hold one in the other's place.
- A studio preview is never an artifact, so it can't be published or read by a reader.

### 8. Engagement can't identify a reader (T7)

- `inbox.engaged` counts an event once per delivery, only for the caller's own delivery of an interactive revision, only for an event its components list, and never for test sends.
- `analytics.engagement` returns nothing below ten.

### 9. One publisher can't affect another (T10)

Each promotion is its own frame with its own opaque origin. Props and drafts are checked against the caller's own publisher. A way to read, change, preview or publish another publisher's draft or promotion is a finding.

### 10. A promotion can't wear out the reader's device badly (T8)

Every prop is bounded, images come only from the asset route, and components stop animating off screen and with reduced motion. We'd like to know what the worst a designer can do is.

## Out of scope

- Clerk, Convex and Vercel themselves, and denial of service against any of them.
- Browser bugs, unless you find one that our design makes worse.
- Social engineering of our staff.
- Misleading words or images in a promotion. Moderation deals with those, as it does for static promotions.
- The static boundary on its own, which the #63 review covers. Anything you notice there is still welcome.

## The code

The repository is public at <https://github.com/Cancey-Dejean/unicorn-email>. Test the commit on `main` we name when the engagement starts, so findings refer to fixed code.

| Area                                 | Where                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Registry and its rules               | `lib/interactive/registry.ts`, `lib/interactive/build-checks.ts`                                      |
| Runtime and components               | `lib/interactive/runtime/`                                                                            |
| Sandbox string                       | `lib/interactive/sandbox.ts`                                                                          |
| Bridge, both sides                   | `lib/interactive/bridge.ts`, `lib/interactive/app-host.ts`, `lib/interactive/runtime/host.ts`         |
| The app's frame                      | `components/interactive-promotion-frame.tsx`, `components/promotion-view.tsx`                         |
| Frames server: document, CSP, routes | `lib/interactive/frames/`, `scripts/build-frames.ts`                                                  |
| Links and the `/interactive/` route  | `convex/lib/interactiveLinks.ts`, `convex/lib/contentLinks.ts`, `convex/http.ts`                      |
| Manifest and props                   | `convex/lib/interactive/manifest.ts`, `convex/lib/interactive/props.ts`                               |
| Storing and publishing               | `convex/lib/interactive/prepare.ts`, `convex/lib/interactive/publishChecks.ts`, `convex/campaigns.ts` |
| Studio previews                      | `convex/templates.ts` (`preparePreview`, `interactivePreviewLink`)                                    |
| Engagement                           | `convex/inbox.ts` (`engaged`), `convex/analytics.ts` (`engagement`)                                   |
| Feature flag                         | `convex/featureFlags.ts`                                                                              |

Our own attacks are `e2e/interactive/malicious.spec.ts`, `kill-switch.spec.ts`, `bridge.spec.ts` and `preview.spec.ts`, with a hostile fixture component in `lib/interactive/runtime/hostile.ts`. Run them with `vp run test:interactive`; they need no network and no accounts. The unit tests are `vp test`.

## Where to test

**Not production.** Real subscribers read promotions at `unicornemail.com`.

We will give you, of your own:

- a Convex development deployment and Clerk development instance, seeded with `vp run seed`;
- a frames server deployed against that deployment, with `FRAMES_ORIGIN` set and the `interactivePromotions` flag on;
- a designer account for each seeded publisher, subscriber accounts that follow them, and a SuperAdmin account for takedowns, the flag and the admin view.

Our shared development deployment runs our CI, and your traffic there would break it.

## Rules

- Only the environment we give you.
- No automated scanning of `unicornemail.com`, `quick-guanaco-269.convex.site` or `unicorn-email-frames.vercel.app`, our production hosts.
- Report a critical finding as soon as you confirm it, rather than waiting for the report.
- Keep findings private until we've fixed them. The repository is public, so please don't open GitHub issues or pull requests about them.

## What we want back

For each finding:

- **Severity:** critical, high, medium or low.
- **Claim broken:** which claim above it breaks, or "new" if it's something we didn't think of.
- **Reproduction:** the input and steps, and what you saw. Where it applies, give the HTML, CSS and props a designer could enter in the studio.
- **Browsers:** which of Chromium, Firefox and Safari it works in.
- **Fix:** what you suggest.

Also tell us which claims you tested and couldn't break, and how hard you tried. That is as useful to us as the findings.

## What happens next

We triage every finding on #77. Every critical is fixed, with a regression test in the malicious component tests, before interactive promotions are on for anyone. We'll ask you to check the fixes for criticals and highs. The gate is passed when no critical finding is open.

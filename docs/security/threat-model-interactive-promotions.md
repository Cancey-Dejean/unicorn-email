# Threat model: interactive promotions (Phase 11)

- **Status:** Reviewed and accepted by the product owner, 2026-11-28 (issue #74). Phase 11 implementation may start, in the order ADR-004 sets.
- **Decision record:** [ADR-004](../adr/004-interactive-promotions.md)
- **Builds on:** [ADR-002, content trust boundary](../adr/002-content-trust-boundary.md), the [trust model](../PLAN.md#trust-model) and the [authorization rules](../PLAN.md#roles)

## Scope

Interactive promotions let a designer place **approved components** in a promotion: a carousel, a countdown, tabs, an accordion, a quiz, a before-and-after slider. Each component is code that Unicorn Email writes or adopts, reviews, and pins in the [component registry](../adr/004-interactive-promotions.md#the-component-registry). A designer chooses components and configures them with props, next to their own HTML and CSS.

**A designer never ships JavaScript.** That was decided by the owner on 2026-11-28. Designer-written code would be a separate tier with its own threat model, and it isn't planned.

Static promotions are unchanged. Everything in ADR-002 still applies to them, and to the static fallback of an interactive one.

## What changes from static promotions

Static promotions are safe mainly because nothing in the frame can run. Interactive promotions take that away: the frame gets `allow-scripts`. The rest of this model is about keeping what `allow-scripts` would otherwise give up.

|                     | Static (today)                                   | Interactive                                                                  |
| ------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------- |
| Code in the frame   | None                                             | The registry's components, only                                              |
| Designer input      | Sanitized HTML and CSS                           | The same, plus a props manifest (JSON)                                       |
| Sandbox             | `allow-popups allow-popups-to-escape-sandbox`    | The same plus `allow-scripts`, never `allow-same-origin`                     |
| Origin              | The content origin (`*.convex.site`) or `srcdoc` | A third origin, separate from the app and the content origin. Never `srcdoc` |
| Talking to the app  | Impossible                                       | A `postMessage` bridge with three message types, plus two in studio previews |
| Per-promotion build | Tailwind compile in Convex                       | None. The registry is built once, in CI, by us                               |

## Assets

What an attacker would want, from most to least valuable:

1. **Sessions.** The Clerk session cookie and the Convex auth token, held by the app's origin.
2. **Other people's data.** Who follows which publisher, inbox contents, account details, the audit log.
3. **The reader's trust in the app's UI.** A promotion that can pass itself off as the app can phish.
4. **Readers' privacy.** Who opened what, when, and from where. Publishers must only ever see aggregates.
5. **Publishers' integrity.** One publisher's promotion must not change or read another's.
6. **Readers' devices.** CPU, memory and battery.
7. **The platform's own pipeline.** The build that produces the registry bundle, and the secrets near it.

## Actors

- **A malicious designer**, or a legitimate designer whose account was taken over. Controls HTML, CSS and props for their own publisher's promotions. The main adversary.
- **A compromised dependency.** A library in the registry, or a build tool, published in a malicious version.
- **A bug in our own component.** Not malicious, but exploitable by the designer's input.
- **A hostile third-party site.** Tries to frame a promotion, or to send messages to the app pretending to be one.
- **A curious publisher.** Tries to learn which individual readers engaged.

Out of scope: a malicious admin, a compromised Convex or Vercel account, and the browser itself being compromised. Browser sandbox bugs are not out of scope; they are why the origin is separate.

## Trust boundaries

```text
 App origin (unicornemail.com)             Third origin (interactive content)
 ┌───────────────────────────┐            ┌─────────────────────────────────────┐
 │ Clerk session, Convex     │  bridge    │ sandbox="allow-scripts allow-popups │
 │ token, the reader's data  │◄──────────►│  allow-popups-to-escape-sandbox"    │
 │                           │ 3 message  │ opaque origin, no storage           │
 │ PromotionFrame (parent)   │ types,     │ registry runtime (ours, pinned)     │
 │ validates every message   │ validated  │ + designer HTML/CSS (sanitized)     │
 └───────────────────────────┘ both sides │ + props manifest (schema-checked)   │
                                          └─────────────────────────────────────┘
 Content origin (*.convex.site): static promotions and images, unchanged
```

1. **Designer input → stored artifact.** HTML and CSS go through the existing sanitizer. Props are validated against each component's schema in the mutation that stores the artifact (`storeInteractiveArtifact`), which sanitizes the HTML exactly as `storeArtifact` does.
2. **Stored artifact → frame.** Served by the third origin on a signed, expiring link, with the same checks as the content origin.
3. **Frame ↔ app.** The bridge. The only way anything crosses.
4. **Registry source → registry bundle.** Our CI, with pinned and reviewed dependencies.

## Threats and mitigations

Each threat names the STRIDE category, what stops it, and how it is tested. "Malicious component tests" are the end-to-end tests the Phase 11 acceptance criteria call for: hostile promotions that try each attack and must fail.

### T1. Reading the session or the app's DOM (information disclosure, elevation of privilege)

A script in the frame tries to read the app's cookies, storage or DOM, or the Convex token in memory.

- The frame never has `allow-same-origin`, so its origin is opaque. A test fails if the interactive sandbox string changes, as `lib/promotion-document.test.ts` does for static frames.
- The frame is loaded from a third origin on a different site from the app, so even a sandbox escape lands on a site that receives no app cookies. That site is a separately registered domain, or until #270 a public-suffix subdomain of our own (`unicorn-email-frames.vercel.app`), which browsers treat as a site of its own in the same way. Not `srcdoc`: a `srcdoc` frame shares the parent's origin when the sandbox fails or is stripped.
- Only our components run. Designer HTML can't contain script (the sanitizer removes `<script>`, event handlers and `javascript:` URLs, and the CSP has no `'unsafe-inline'` for scripts).
- **Test:** a promotion whose props and HTML try every known way to get script into the frame. The parent page checks that no message other than the three allowed types ever arrives and that `document.cookie` was never read from the frame.

### T2. Script gadgets: turning designer HTML into code (elevation of privilege)

The designer can't write script, but our components might execute it for them. Frameworks that read instructions from markup (`x-on:click`, `hx-get`, `v-html`, template expressions in attributes) turn sanitized HTML into code. So does any component that sets `innerHTML` from a prop, or evaluates a string.

- **The registry rule that matters most:** a component reads its configuration only from its props manifest, never from the designer's markup. No component or library may scan the DOM for attributes or templates.
- Text props are rendered with `textContent`. A prop that holds rich text is a separate prop type that goes through the same sanitizer as the HTML, and is rendered as sanitized markup with no script.
- No `eval`, `new Function`, string `setTimeout`, or dynamic `import()` of a computed URL. The frame's CSP has no `'unsafe-eval'`, and the registry build fails on these in a lint step.
- Libraries that ship a template language or a markup-driven mode (Alpine, htmx, Vue's runtime compiler) are not allowed in the registry.
- **Test:** for each component, a promotion whose markup and text props contain the attack strings for every library in the registry.

### T3. DOM clobbering (tampering)

Designer HTML with `id` or `name` attributes can replace globals that a component reads, for example `<a id="config">` makes `window.config` an element.

- Components never read globals by name and never look up elements by `id`. Each component receives its root element and props from the runtime.
- The runtime keeps its own state in module scope, not on `window` or `document`.
- The sanitizer's policy already allows no `name` attribute; it keeps `id`, which designers need for CSS and in-page links (`globalAttributes` in `convex/lib/sanitize/policy.ts`). The runtime mounts each component in its own shadow root, so a component looking up elements inside its root never finds the designer's.
- **Test:** a promotion that defines `id` and `name` for every identifier the runtime and components use.

### T4. Impersonating the app, phishing (spoofing)

A component draws a convincing sign-in prompt, or covers the frame with a fake "Session expired" overlay.

- The frame can't draw outside its own box. No `allow-top-navigation`, `allow-modals` or `allow-pointer-lock`, and no fullscreen.
- No component renders a password field, and no component submits anything. `form-action 'none'` and no `connect-src` mean typed text has nowhere to go except the bridge, which has no message for it.
- Publisher identity stays visible around the frame, drawn by the app, as it is today.
- Moderation sees what readers see, including the interactive version, with a report button as today.
- **Residual risk:** a designer can still draw text that says anything, as with a static promotion. That is moderation's job.

### T5. Exfiltrating data, tracking readers (information disclosure)

A component, a compromised library or a crafted prop tries to send data out: an image beacon, a `fetch`, a WebSocket, a prefetch, a navigation with data in the URL.

- CSP on the third origin: `default-src 'none'`, scripts only from the registry bundle by hash, `connect-src 'none'`, `img-src` only Unicorn Email's asset route and `data:`, no `prefetch-src`, `form-action 'none'`, `base-uri 'none'`.
- The frame holds nothing worth stealing: the artifact is the same for every recipient and carries no reader data (ADR-002, "Never put privileged data in the artifact or its URL").
- Engagement goes through the bridge, not the network (T7).
- Links are `https:` only and open in a new tab, the same as today. A link that carries data in its URL is a link the reader chose to click.
- **Test:** a promotion that tries every request type the platform knows about; a CSP violation report endpoint on the third origin records any attempt in CI, and the test fails on any request that leaves the frame.
- **WebRTC, which CSP doesn't cover.** Found by the malicious component tests (issue 76): a peer connection in the sandboxed frame reaches STUN and TURN servers over UDP, outside `connect-src`, and the far end learns the reader's IP address. No component needs it, so the runtime removes every `RTC…` global before anything mounts (`lib/interactive/runtime/lockdown.ts`). A frame a component creates can't hand them back, because its opaque origin is cross-origin to the promotion's. A test checks the shipped runtime does this.

### T6. Forging or abusing bridge messages (spoofing, tampering)

A hostile site, another frame, or the promotion itself sends messages the app trusts too much.

- The parent accepts a message only when `event.source` is that frame's `contentWindow`. A sandboxed frame without `allow-same-origin` always reports its origin as `"null"`, so the origin can't be checked; the source check is what identifies the frame, and the parent holds a reference to each frame's window (ADR-004).
- Every message is validated against a schema (types, enums, bounds) and anything else is dropped without a reply. Three types only:
  - `height`: an integer, clamped to a maximum, rate-limited.
  - `navigate`: an absolute `https:` URL. The app only ever opens it in a new tab, never navigates itself.
  - `engagement`: an event name from the component's own fixed list. No free text, no identifiers, no values.
- The parent never sends the frame anything sensitive. What it sends (theme, reduced-motion preference, width) is the same for every reader.
- A frame that navigates itself to another page keeps the same `contentWindow`. The app removes the frame on its second load and accepts nothing more from it. Found while building the bridge (issue 76). A message the new page posts before its own load event can still arrive, but it is one of the three bounded types.
- `navigate` is acted on only while the reader's click is still active, and at most once a second.
- **Preview-only messages (issue 77).** A studio preview may also send `select` (a slot index, 0–19) and `status` (counts 0–20, or `refused`). Readers' hosts never accept them, and the studio's host does only for the frame it rendered, rate-limited, with the index checked against the components placed. They carry no free text, so a draft can't use them to put words in the studio. At worst a forged `select` opens a different component of the designer's own draft.
- **Test:** messages from the wrong source, the wrong origin, with extra fields, with oversized or malformed values, and at a flood rate.

### T7. Engagement data that identifies a reader (information disclosure)

A publisher wants to know which reader clicked slide 3, or uses engagement events to fingerprint.

- The bridge carries an event name and nothing else. The app adds which delivery it came from, on the server, and stores only counts.
- Engagement is reported the way promotion reports are: aggregates with the same minimum cohort (`minimumCohort` in `convex/lib/analytics.ts`, 10), no per-subscriber view.
- Counting is idempotent per delivery and event name, so a component can't inflate counts by looping.
- **Test:** the analytics tests assert that no query returns engagement below the cohort or per reader.

### T8. Exhausting the reader's device (denial of service)

A prop drives a component into heavy work: a carousel with 100,000 slides, a countdown ticking every millisecond, a 50 MB image.

- Every prop schema has bounds: list lengths, string lengths, number ranges, intervals.
- Images come only from the asset route, which already limits size and type.
- The frame is on a different site, so the browser runs it in its own process where site isolation exists, and a hung frame doesn't freeze the app.
- Components stop animating when the frame is off screen or `prefers-reduced-motion` is set.
- **Residual risk:** one of our components with a bug that loops. Caught by review and the registry's tests, and turned off with the kill switch (T11).

### T9. A compromised dependency or build (tampering, supply chain)

A library in the registry, or a tool in the build, is published in a malicious version.

- The registry pins every library to an exact version with its integrity hash, and a person reviews the code of that version before it is added. Updating is a new review, not a Dependabot merge.
- The bundle is built in CI from the lockfile with `--frozen-lockfile`, with no secrets in the job and no network after install. Its hash is recorded in the registry, and the third origin serves only a bundle with that hash, as the document's one inline script, allowed by that hash in the CSP.
- There is no per-promotion build. Designer input never reaches a build tool, so it can't attack one. This makes most of epic #75 (an isolated build pipeline for designer code) unnecessary; ADR-004 says what remains of it.
- **Test:** CI fails if the built bundle's hash doesn't match the registry, or if a library's installed version or integrity differs from its entry.
- **Review:** the supply-chain release gate (#77) is recorded in [supply-chain-review.md](supply-chain-review.md): what goes into the bundle, what builds it, and the reviewer's sign-off.

### T10. One publisher affecting another (tampering, information disclosure)

- Each promotion is its own frame and its own opaque origin. Frames can't reach each other.
- Props are stored with the artifact and validated against the publisher's own promotion, as everything is today (authorization rule 3).
- No component has shared state, storage or a network to share it through.

### T11. Something goes wrong after launch (all)

- **Kill switch:** an `interactivePromotions` feature flag, like `contentOrigin`. Off means every interactive promotion renders its static fallback in the existing static frame, immediately, with no deploy.
- **Per component:** each registry entry can be withdrawn. A promotion that uses a withdrawn component renders its static fallback.
- **Checked at every step (issue 76):** both switches stop new links (`signedInteractiveLink`), switch open readers to the fallback, because the link queries are live, and stop links already handed out, because the `/interactive/` route checks them again (`404` with the flag off, `410` for a withdrawn component or a promotion taken down).
- **Static fallback is required:** an interactive promotion can't be published without one, and it is what readers without JavaScript, readers with the tier off, and moderation's quick view see.
- **Test:** with the flag off, the malicious component tests and the full static e2e suite pass, and no request reaches the third origin.

### T12. Draft previews (spoofing, information disclosure)

A draft runs in the studio before anyone reviews it, on a link that exists before publishing.

- It is the same designer input as a published promotion, checked by `prepareInteractive`, served under the same sandbox and CSP, so T1–T5 and T8 apply unchanged.
- The link is issued only to the publisher's members, lasts five to ten minutes, is signed for its own purpose (`interactive-preview`), so it isn't accepted as a reader's link or the other way round, and stops working when the draft changes.
- The frames server answers it only as a frame (`Sec-Fetch-Dest: iframe`), and nothing caches it. `frame-ancestors` already limits embedding to the app.
- The preview is never an artifact (it isn't in `renderArtifacts`), so publishing can't pick it up.
- The flag and a withdrawn component switch previews off as they do for readers.
- **Test:** `e2e/interactive/preview.spec.ts`, and the route's and mutation's unit tests (`convex/interactivePreview.test.ts`).

## How the malicious component tests are built (issue 76)

`e2e/interactive/malicious.spec.ts` and `kill-switch.spec.ts` run in Chromium, Firefox and WebKit in CI, with no network. The frames document comes from the real frames server code with its real CSP and sandbox, and designer input goes through `prepareInteractive`, which is what `storeInteractiveArtifact` stores. Any request that leaves the frame, any WebSocket, new window or dialog fails the test. The test runtime records every CSP violation in the frame (`securitypolicyviolation`), in place of a report endpoint, so the tests show attempts were refused by policy and not by chance.

- **T1 and T5:** a fixture component gone bad (`exfiltrate`, `lib/interactive/runtime/hostile.ts`) reaches for the cookie, storage, the parent's document and location, top navigation and `document.domain`, and tries `eval`, `fetch`, XHR, WebSocket, EventSource, a beacon, workers, `import()`, every loading element, stylesheets, prefetch and preload, CSS `@import`, fonts and backgrounds, a form, and WebRTC. Each must be refused and nothing may reach the network, except the fetch preload WebKit lets through (see "Residual risks"). A promotion whose markup carries every known way to get script into a page must store and run with none of it running.
- **T2:** every registry component that ships, and the fixtures, gets attack strings in every text and rich-text prop. Nothing may run, no component may draw a script, frame, handler attribute or `javascript:` URL, and a text prop must show as the same text.
- **T3:** markup with an `id` and a `name` for every identifier the runtime, the bridge and the components use. Sanitized, the components work as normal. Served with `name` kept, as if the sanitizer failed, `name` clobbers `document`'s own methods and the runtime refuses; it never mounts anything other than what the manifest says.
- **T6:** a component posting unlisted events, extra fields and an environment of its own (the rest is in `bridge.spec.ts`).
- **T6 and T12 (issue 77):** `preview.spec.ts` runs the app's real `InteractivePromotionFrame` against the preview path: the studio hears the runtime's status and the slot clicked, hovering outlines a component, a reader's document sends neither message and draws no outline, and a preview opened as a page of its own is refused.
- **T11:** with the `/interactive/` route answering `404` (flag off) or `410` (a component withdrawn, a promotion taken down), the frame gets no document and nothing runs. With no link, the app's real `PromotionView` draws only the static frame and nothing reaches the third origin.

## Residual risks

- **Browser bugs.** A sandbox or site isolation bug in the browser could still expose something. The separate origin limits what that would reach; it doesn't remove the risk.
- **Our own components.** Every component is code we're responsible for. Review, tests, bounded props and the per-component kill switch reduce this; a penetration test (#77, [brief](penetration-test-brief.md)) is a release gate.
- **A fetch preload in WebKit.** Found by the malicious component tests (issue 76): WebKit doesn't check `<link rel="preload" as="fetch">` against `connect-src`, so in Safari a component can request any URL, with data in it, and read the response, with no CSP violation reported. Every other kind of preload, and every other request, is refused, and Chromium and Firefox refuse this one too. Designer markup can't contain `<link>` (the sanitizer removes it), so only registry code can do this, and the frame holds nothing particular to the reader: what leaks is the reader's IP address and when they opened the promotion, as for a frame navigating itself, but not limited to once per view. A `MutationObserver` can't remove the link in time, because WebKit starts the fetch as it is inserted, and wrapping every way to insert markup would narrow the gap rather than close it, so the runtime doesn't try. Review and pinned libraries (T9) are what keep it from happening. The test expects exactly this one request in WebKit, so any other fails, and it will fail when WebKit fixes it, which is when to remove the exception.
- **A frame navigating itself.** CSP has no directive that stops a page navigating its own frame (`navigate-to` was dropped from the standard). A component with a bug, or a compromised library, could navigate the frame to another site once, telling it the reader's IP address and when they opened the promotion. The app removes the frame as soon as it loads a second document (T6), so this happens at most once per view. Review and pinned libraries (T9) are what keep it from happening at all.
- **Social engineering.** A promotion can still say misleading things. Moderation handles that, as it does for static promotions.

## Review checklist

Confirmed by the owner on 2026-11-28:

- [x] Designer-written JavaScript is out of scope (decided 2026-11-28).
- [x] The third origin is a separately registered domain, not a subdomain of the app's or the content origin's (ADR-004).
- [x] The bridge has exactly three message types, and engagement carries an event name only.
- [x] Every interactive promotion must have a static fallback.
- [x] Epic #75 is narrowed to the registry's CI build and the third origin, since there is no per-promotion build.

Amended on 2026-11-29 by the owner: the third origin may start on `unicorn-email-frames.vercel.app`, a project of its own on Vercel. `vercel.app` is on the Public Suffix List, so that address is its own site, gets no app cookies and has its own origin. Moving to a registered domain is issue #270.

- [x] The external security review (#63) is finished before the interactive tier is turned on for anyone.

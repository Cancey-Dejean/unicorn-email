# ADR-002: Content trust boundary

- **Status:** Accepted, 2026-10-10. Extended 2026-10-25 for the studio preview, the sanitizer boundary and the path to a separate content origin (issue #45), for where the sanitizer runs (issue #44), 2026-10-30 for public brand pages (issue #160), and 2026-11-14 for the content origin (issue #61); previously titled "Promotion frame sandbox".
- **Context:** issues #16, #44 and #45; trust model in [PLAN.md](../PLAN.md#trust-model)

## Context

Designer-authored HTML and CSS is untrusted. A malicious designer, or one whose account is taken over, could try credential theft, phishing overlays, tracking, reading another person's data or abusing resources. That content is shown in four places: the inbox reading pane, the immersive reader, the studio's live preview and, for promotions a publisher made public, the public brand pages.

The plan called for rendering it in `<iframe sandbox="" srcdoc>`: no scripts, opaque origin. Building the frame showed a problem with a completely empty sandbox. Links still work, but with no popup permission a clicked link navigates the frame itself. The promotion is replaced inside the reading pane by the destination site, or by a blank frame when that site refuses to be embedded. Promotions exist to be clicked through, so this breaks the product's main action.

## Decision

### One frame for every view

`PromotionFrame` (`components/promotion-frame.tsx`) is the only way promotion content reaches the page. The reading pane, the immersive reader and the studio preview all use it, so a designer previews exactly what a reader will get. It renders:

```html
<iframe
	sandbox="allow-popups allow-popups-to-escape-sandbox"
	referrerpolicy="no-referrer"
	srcdoc="…"
></iframe>
```

and the framed document (`promotionDocument` in `lib/promotion-document.ts`) sets `<base target="_blank">`, so every link opens in a new tab. The sandbox string is `promotionFrameSandbox` in the same file, and `lib/promotion-document.test.ts` fails if a flag is added or removed.

What stays blocked:

- **No `allow-scripts`.** Promotion content cannot execute code.
- **No `allow-same-origin`.** The content has an opaque origin: no access to the app's cookies, storage or DOM. In particular the Clerk session and the Convex auth token, which live in the app's cookies and JavaScript memory, are out of its reach. `e2e/studio.spec.ts` checks from the page that the preview's document can't be reached across the boundary.
- **No `allow-forms`, `allow-top-navigation`, `allow-modals` or `allow-downloads`.**
- A Content-Security-Policy `<meta>` inside the document as defence in depth: `default-src 'none'`, inline styles only, images over `https:` or `data:`, fonts from `data:` only, `form-action 'none'`. With no `connect-src`, nothing in the frame can make requests that might carry data out.
- `referrerpolicy="no-referrer"`: the app's URLs, which carry delivery and template IDs, are not sent to image hosts.

What the two added flags allow:

- `allow-popups`: a link the reader clicks may open a new tab. Without scripts, content cannot open one by itself.
- `allow-popups-to-escape-sandbox`: that new tab is an ordinary tab. Without it the destination site would inherit the sandbox and load with scripts disabled, which breaks nearly every site.

### Public brand pages

Public brand pages (`/brands/[slug]` and an email's own link, `/brands/[slug]/[promotionId]`) show a promotion's current revision to anyone, signed in or not. They change nothing here:

- They render through the same `PromotionFrame`, with the same sandbox, CSP and `<base target="_blank">`, so a public email looks exactly as it does in the inbox.
- They render the same stored sanitized artifact, unchanged. The anonymous query resolves it on the server from the promotion's current revision; it never accepts a revision or artifact ID from the client, and returns nothing for a promotion that isn't public, active and sent.
- Artifacts were already identical for every recipient and carry no privileged data, so showing one to a visitor reveals nothing a follower couldn't see. A signed-out page has no Clerk session or Convex auth token to protect, and on a signed-in page the opaque origin keeps them out of reach as before.

Making a promotion public widens who can see it, not what it can do. The move to a separate content origin applies to these pages with the rest.

### The studio preview

The preview shows the designer's working draft, before anything is published. It is debounced (the frame reloads once typing pauses, `components/studio/use-live-preview.ts`) and an update that is overtaken is cancelled and never shown (`lib/latest-runner.ts`), so a slow result can't replace a newer one. Tailwind compilation (issue #43) runs in that same step, in a Web Worker, before the result is sanitized; a compile that runs past 5 seconds stops the worker.

The width presets change the width of the frame's container, never a zoom, so the promotion's own media and container queries respond as they will for a reader. Pane matches the reading pane's frame exactly (`paneFrameWidth`, measured by `e2e/inbox.spec.ts`).

Every studio view of a draft (the live preview, the gallery thumbnails, history and the edit-conflict comparison) sanitizes it first, with the same code that stores artifacts. Drafts are visible only to members of the owning publisher, so even an unsanitized draft could only ever reach its own team, and the frame would contain it exactly as it contains a published promotion.

### Where sanitizing happens

The frame contains content; it does not clean it. The sanitizer (issue #44, `convex/lib/sanitize/`) is the other half of the boundary:

- **One policy** (`policy.ts`), an allowlist: tags, attributes, URL schemes and CSS at-rules not named there are removed. Scripts, event handlers, forms and their controls, embedded documents (`iframe`, `object`, `embed`), inline SVG and MathML, `@import` and remote fonts go; links must be absolute `https:` URLs and images `https:` or `data:` images.
- **HTML** is parsed by parse5, which follows the HTML standard's parsing algorithm as browsers do, filtered as a tree and serialized again, so what is stored is exactly what was checked and re-parses to the same tree. **CSS** is parsed by css-tree; every `url()`, `image-set()` string and unparsed value (including custom properties) is checked, and `<` is escaped so CSS can't close its `<style>` element. `promotionDocument` also escapes `</style` for any content that reaches it.
- **It runs where artifacts are stored.** `storeArtifact` (`convex/promotions.ts`) sanitizes whatever it is given before inserting, and it and `storeInteractiveArtifact` beside it (ADR-004) are the only code that writes `renderArtifacts` (a test checks this). Callers pass the designer's source; none of them can store content by vouching for it. Readers are only ever sent stored artifacts, so nothing unsanitized reaches a reader's frame.
- **The same code runs in the studio**, so what a designer sees is what a reader gets, including anything the sanitizer removed. Each removal comes with the line it was on, for the prepublish checks (#47).
- Oversized source (over 200,000 characters of HTML or CSS) is refused before parsing, and output that escaping grows past 600,000 bytes is refused too.

The plan called for a Convex Node action. Neither parse5 nor the parts of css-tree used need Node, so the sanitizer runs in Convex's default runtime and in the browser, inside the mutation that stores the artifact. That makes "only sanitized output is stored" a property of the one write path rather than of every caller. A near-limit promotion takes about 30 ms. Tailwind's compiler doesn't need Node either, so its publish compile (#43, `convex/tailwind.ts`) is an ordinary internal action. It runs before this step, and its output is sanitized like any other CSS.

### Images only from Unicorn Email

Decided by the owner on 2026-11-01 (#101). A promotion's images load only from Unicorn Email's own asset route: the frame's CSP is `img-src <site URL>/assets/ data:`, and a prepublish check blocks an image on another site in `src`, `srcset`, a style attribute or the CSS. An image on another site works as a tracking pixel, telling that site the reader's IP address and when they opened it, which breaks the follow consent's promise that publishers never see who you are and the plan's rule against tracking pixels. Promotions already published with such images stop showing them. The sanitizer's syntax rules are unchanged; the CSP is what enforces this for every view, and the check is what tells the designer.

### Uploaded images

Publishers' images (issue #46) are served by a Convex HTTP action at `<site URL>/assets/<asset ID>`, an ordinary `https:` URL that passes the sanitizer and is the only remote address the frame's `img-src` allows. Their type is read from the file's bytes on upload, never from the name or the browser's claim, and only PNG, JPEG, GIF, WebP and AVIF are accepted; SVG isn't, because an SVG opened on its own runs script on the origin that serves it. Each file is served with that type, `nosniff`, and `Content-Security-Policy: default-src 'none'; sandbox`, so a browser never treats it as a page. The URLs are public, as readers' frames load them without signing in, and the IDs aren't guessable.

`lib/promotion-document.test.ts` and `convex/lib/sanitize/sanitize.test.ts` are the regression suite for this boundary. Both run with `vp test` in CI.

## The content origin

The sandbox gives promotion content an opaque origin inside the app's page. That is enough for static HTML and CSS, but it leaves the content one browser bug away from the app's origin, and it rules out scripted content: a script running inside the app's page can only be kept from the app by an opaque origin, and the browser treats `allow-scripts` with `allow-same-origin` as no sandbox at all.

Phase 7 serves published promotions from a separate origin. Issue #61 built the origin; #62 moved the frame onto it behind a flag, keeping `srcdoc` as the fallback.

### Where

The Convex site (`https://<deployment>.convex.site/content/…`), which already serves uploaded images. It is a different site from the app, so the browser sends it none of the app's cookies, and nothing on it reads or sets any. A subdomain of the app's domain would not do: Clerk sets a cookie on the whole of `unicornemail.com`, so `content.unicornemail.com` would receive it. A separately registered domain would also work, at the cost of buying it and its DNS and production setup, for no gain in isolation.

### Signed, expiring links

The plan's first idea was content-hash URLs with no auth. Those would make a promotion readable by anyone who learns the URL, forever, including one that was never public. Instead each link is signed for one promotion's artifact and expires (`convex/lib/contentLinks.ts`):

- `inbox.contentLink` issues one to the recipient of a delivery, and `brands.contentLink` to anyone for a public email, with the same checks as the queries that return the content itself. Nobody else gets one, and nobody gets one for a promotion that was taken down.
- The signature is HMAC-SHA-256, with `CONTENT_SIGNING_SECRET` on the deployment, over the promotion ID, artifact ID and expiry time.
- Links are issued per hour and last until the end of the next one, so a link is valid for one to two hours. The client sends its current hour rather than the query reading the clock, so the query's result, and the browser's cached document, stay the same for that hour. An hour more than one away from the server's is refused.
- Without `CONTENT_SIGNING_SECRET` no link is issued, and the app renders in place with `srcdoc` as before.

### What it serves

`GET /content/<artifact ID>?p=<promotion ID>&e=<expiry>&s=<signature>` (`convex/http.ts`) checks the signature and expiry, then reads the promotion and artifact fresh: a promotion taken down gets `410`, even on a link already handed out. It serves the same document as `srcdoc` (`convex/lib/promotionDocument.ts`, shared by both), with these headers (`convex/lib/contentOrigin.ts`):

- **`Content-Security-Policy`**: the document's own policy, plus two directives a `<meta>` tag can't carry. `frame-ancestors` names the app origins in `CONTENT_FRAME_ANCESTORS`, so no other site can frame a promotion. `sandbox allow-popups allow-popups-to-escape-sandbox` repeats the frame's sandbox, so a link opened on its own, outside any frame, still can't run code and still has an opaque origin.
- **`Cache-Control: private, max-age=<until the link expires>`**: only the reader's browser keeps it, and only for the link's life. A takedown still applies at once in the app, because its queries stop issuing the link and the frame is removed.
- `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`.

### The frame and the flag

`PromotionFrame` takes a `src`. With one it loads the promotion from the content origin, under the same sandbox; without one it renders the document in place with `srcdoc`, exactly as before.

- The inbox's reading pane and immersive reader (`inbox.contentLink`, through `useDelivery`), the public brand pages (`brands.contentLink`, fetched on the server with each page) and the admin's promotion sheet (`admin.contentLink`) pass a link. The admin link is null for a promotion taken down, which the origin no longer serves, so the sheet shows it in place for review.
- The studio keeps `srcdoc`: drafts have no artifact yet, and they already run with no same-origin access.
- The hour a link is asked for is fixed while the same promotion stays open (`useLinkWindow`). A link only has to be valid when the frame loads, and renewing it would reload the frame and lose the reader's place.
- While the link is loading the frame is held empty, so it doesn't load the promotion twice.

The switch is the `contentOrigin` feature flag, a row in Convex's `featureFlags` table rather than an environment variable or a build setting. Every link query reads it, so turning it off makes them all return null at once, for every open reader, and their frames fall back to `srcdoc` without a reload or a deploy:

```bash
bunx convex run --prod featureFlags:set '{"name": "contentOrigin", "enabled": false}'
```

A flag with no row is off, and `featureFlags.set` is internal, so only someone with the deployment's CLI access can change it. In CI, `E2E_CONTENT_ORIGIN=on` makes the end-to-end tests fail if a reader's frame renders in place, so the suite runs against the content origin.

That move is a prerequisite for any scripted content (Phase 11).

## Consequences

- The destination of a link is an arbitrary external site, as with a link in any email. Limiting links to `https:` and warning about deceptive ones is the sanitizer's and moderation's job (Phases 4 and 6).
- The frame cannot report its content height without scripts, so it fills its container and scrolls internally.
- Every reload of the preview replaces the frame's document, so its scroll position resets after an edit. Accepted for now: the debounce keeps reloads to one per pause.
- Changing the sandbox flags, the CSP or the frame component is a change to this decision and needs an update here.

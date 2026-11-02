# ADR-002: Content trust boundary

- **Status:** Accepted, 2026-10-10. Extended 2026-10-25 for the studio preview, the sanitizer boundary and the path to a separate content origin (issue #45), for where the sanitizer runs (issue #44), and 2026-10-30 for public brand pages (issue #160); previously titled "Promotion frame sandbox".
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
- **It runs where artifacts are stored.** `storeArtifact` (`convex/promotions.ts`) sanitizes whatever it is given before inserting, and it is the only code that writes `renderArtifacts` (a test checks this). Callers pass the designer's source; none of them can store content by vouching for it. Readers are only ever sent stored artifacts, so nothing unsanitized reaches a reader's frame.
- **The same code runs in the studio**, so what a designer sees is what a reader gets, including anything the sanitizer removed. Each removal comes with the line it was on, for the prepublish checks (#47).
- Oversized source (over 200,000 characters of HTML or CSS) is refused before parsing, and output that escaping grows past 600,000 bytes is refused too.

The plan called for a Convex Node action. Neither parse5 nor the parts of css-tree used need Node, so the sanitizer runs in Convex's default runtime and in the browser, inside the mutation that stores the artifact. That makes "only sanitized output is stored" a property of the one write path rather than of every caller. A near-limit promotion takes about 30 ms. Tailwind's compiler doesn't need Node either, so its publish compile (#43, `convex/tailwind.ts`) is an ordinary internal action. It runs before this step, and its output is sanitized like any other CSS.

### Images only from Unicorn Email

Decided by the owner on 2026-11-01 (#101). A promotion's images load only from Unicorn Email's own asset route: the frame's CSP is `img-src <site URL>/assets/ data:`, and a prepublish check blocks an image on another site in `src`, `srcset`, a style attribute or the CSS. An image on another site works as a tracking pixel, telling that site the reader's IP address and when they opened it, which breaks the follow consent's promise that publishers never see who you are and the plan's rule against tracking pixels. Promotions already published with such images stop showing them. The sanitizer's syntax rules are unchanged; the CSP is what enforces this for every view, and the check is what tells the designer.

### Uploaded images

Publishers' images (issue #46) are served by a Convex HTTP action at `<site URL>/assets/<asset ID>`, an ordinary `https:` URL that passes the sanitizer and is the only remote address the frame's `img-src` allows. Their type is read from the file's bytes on upload, never from the name or the browser's claim, and only PNG, JPEG, GIF, WebP and AVIF are accepted; SVG isn't, because an SVG opened on its own runs script on the origin that serves it. Each file is served with that type, `nosniff`, and `Content-Security-Policy: default-src 'none'; sandbox`, so a browser never treats it as a page. The URLs are public, as readers' frames load them without signing in, and the IDs aren't guessable.

`lib/promotion-document.test.ts` and `convex/lib/sanitize/sanitize.test.ts` are the regression suite for this boundary. Both run with `vp test` in CI.

## The path to a separate content origin

The sandbox gives promotion content an opaque origin inside the app's page. That is enough for static HTML and CSS, but it leaves the content one browser bug away from the app's origin, and it rules out scripted content: a script running inside the app's page can only be kept from the app by an opaque origin, and the browser treats `allow-scripts` with `allow-same-origin` as no sandbox at all.

The planned next step (Phase 7, hardening) is to serve artifacts from a separate, cookieless origin, for example `https://content.<app domain>/a/<artifact hash>`:

1. Published artifacts are immutable and identical for every recipient, so they can be static files addressed by content hash, with no cookies, no auth and long cache lifetimes.
2. `PromotionFrame` switches from `srcdoc` to `src` pointing at that origin, keeping the same sandbox flags. Every view changes with it, public brand pages included, because there is only one frame.
3. The content origin sends the CSP as a response header instead of a `<meta>` tag, and `frame-ancestors` limited to the app's origin.
4. The studio preview keeps `srcdoc` for unpublished drafts, which have no artifact yet; it already runs with no same-origin access.

That move is a prerequisite for any scripted content (Phase 11). It is not needed for Phases 4 to 6, which render static, sanitized HTML and CSS only.

## Consequences

- The destination of a link is an arbitrary external site, as with a link in any email. Limiting links to `https:` and warning about deceptive ones is the sanitizer's and moderation's job (Phases 4 and 6).
- The frame cannot report its content height without scripts, so it fills its container and scrolls internally.
- Every reload of the preview replaces the frame's document, so its scroll position resets after an edit. Accepted for now: the debounce keeps reloads to one per pause.
- Changing the sandbox flags, the CSP or the frame component is a change to this decision and needs an update here.

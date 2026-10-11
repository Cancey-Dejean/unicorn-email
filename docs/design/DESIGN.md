# Email Mark design foundations

**Status:** Frozen at design sign-off on 2026-10-10. All ten screen groups are approved by the product owner (see `/design` and [`references.md`](references.md)). Changes from here need the owner's approval and an entry in `references.md`.

Email Mark uses [shadcn-svelte](https://shadcn-svelte.com/) on Tailwind CSS v4 **as-is**. There are no custom color tokens, type scale or spacing scale to maintain.

## What we use

| Concern                                | Source                                          | Where                                      |
| -------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Colors, light and dark                 | shadcn-svelte `neutral` theme                   | `src/styles/theme.css` (already installed) |
| Radius                                 | shadcn-svelte `--radius`                        | `src/styles/theme.css`                     |
| Type scale, font weights, line heights | Tailwind defaults (`text-sm`, `text-base`, …)   | —                                          |
| Spacing and sizing                     | Tailwind defaults (`p-4`, `gap-2`, `size-9`, …) | —                                          |
| Font family                            | Tailwind default `font-sans`                    | —                                          |
| Components                             | shadcn-svelte primitives                        | `src/lib/components/ui`                    |
| Icons                                  | `@lucide/svelte`                                | —                                          |
| Focus ring, hover and disabled states  | shadcn-svelte component defaults                | —                                          |

## Rules

1. **Don't add tokens.** If a design seems to need a new color, size or font, use the nearest shadcn-svelte or Tailwind default instead. Changing `theme.css` needs the product owner's say-so. One value differs from stock shadcn: light-mode `--muted-foreground` is `oklch(0.52 0 0)` instead of `0.556`, approved by the owner in the review pass so muted text reaches 4.5:1 on `bg-muted` and `bg-accent`.
2. **Use semantic color classes** in designs and in the app: `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-sidebar`, `bg-primary`, `bg-accent`, `text-destructive`. These switch with dark mode automatically. Avoid raw `neutral-*` classes for app chrome.
3. **Accent colors come from Tailwind's default palette**, used sparingly and never as the only signal: `blue-600` for the unread dot, `amber-500` for a favorite star, `emerald-700` for the verified mark. Each is paired with text or an accessible name.
4. **Start from a shadcn-svelte block, then a component, then hand-built — in that order.** Before designing a screen, check [shadcn-svelte blocks](https://www.shadcn-svelte.com/blocks) for one that fits and build on it. Add blocks and components with `pnpm dlx shadcn-svelte@latest add <name>`.
5. **Dark mode** uses the `.dark` class already wired in `src/styles/globals.css`.
6. **Motion** uses Tailwind and `tw-animate-css` defaults. Wrap non-essential animation in `motion-safe:` so it is skipped under `prefers-reduced-motion`. `globals.css` also cuts every animation and transition to near zero under reduced motion, which covers the shadcn-svelte components.
7. **Promotions are the exception.** Designer-authored content inside the sandboxed frame brings its own colors and type; app chrome around it stays neutral so the promotion carries the color.
8. **Accent text needs a dark partner.** `text-emerald-700`, `text-amber-700` and `text-blue-700` are always written with `dark:text-…-400`; the 700 shades fail contrast on the dark background.

## Blocks in use

| Block                                                  | What we use it for                                                                                                                                             | Files                                                                                                                                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`dashboard-01`](https://www.shadcn-svelte.com/blocks) | The app shell: collapsible sidebar, header and inset layout. Its cards, chart and data table are the starting point for the studio dashboard and list screens. | `src/lib/components/app-sidebar.svelte`, `nav-*.svelte`, `site-header.svelte`, `section-cards.svelte`, `chart-area-interactive.svelte`, `data-table*.svelte`; reference page at `/dashboard-01` |

Changes made to the block for Email Mark: navigation and user data replaced with subscriber placeholders; the "Quick Create" and mail buttons removed from the sidebar (Email Mark has no compose); sidebar collapses to icons instead of off-canvas; header takes a title and action slot.

## Chosen direction

Option 1 with the icon rail of option 3 — see [`references.md`](references.md#01--overall-direction) and [`designs/01-overall-direction/chosen.svelte`](../../designs/01-overall-direction/chosen.svelte).

- **Layout:** the `dashboard-01` shell (collapsible icon sidebar, header, inset content). The inbox is a full-width table with bulk actions; a promotion opens in a side sheet (see 02 in `references.md`).
- **Density:** one-line rows at `text-sm`.
- **Chrome:** neutral and quiet; borders over shadows.
- **Keep screens sparse.** Show little at once: one slim bar, the main content as the dominant element, and secondary things (settings, checks, history, details) one click away in a popover, menu or sheet rather than in permanent panels. Set by the owner when picking the editor design (07 in `references.md`).

## Component inventory

What Phase 2 and later reuse, traced from the ten chosen designs. Parts under `designs/` are not imported by the app; when a screen is built, its parts move into `src/lib/components/` and their mock state is replaced by Convex queries and mutations.

### Chosen design per screen group

| Group                    | Chosen file                                       |
| ------------------------ | ------------------------------------------------- |
| 01 Overall direction     | `designs/01-overall-direction/chosen.svelte`      |
| 02 Inbox                 | `designs/02-inbox/option-3.svelte`                |
| 03 Reader                | `designs/03-reader/option-1.svelte`               |
| 04 Search, subscriptions | `designs/04-search-subscriptions/option-1.svelte` |
| 05 Empty, loading, error | `designs/05-inbox-states/chosen.svelte`           |
| 06 Studio lists          | `designs/06-studio-lists/chosen.svelte`           |
| 07 Studio editor         | `designs/07-studio-editor/option-4.svelte`        |
| 08 Publish flow          | `designs/08-studio-publish/option-3.svelte`       |
| 09 Admin                 | `designs/09-admin/option-2.svelte`                |
| 10 Auth and onboarding   | `designs/10-auth-onboarding/option-3.svelte`      |

The inbox design in 02 replaces the list and reading-pane layout shown in 01; 01 stays as the record of the shell, sidebar and density.

### App components (`src/lib/components/`), reused as they are

| Component                                                | Used for                                                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `promotion-frame.svelte`                                 | The one sandboxed renderer for a promotion: inbox sheet, reader, editor preview, template thumbnails, admin preview |
| `code-editor.svelte`                                     | CodeMirror editor for HTML and CSS, themed from the tokens                                                          |
| `app-sidebar.svelte`                                     | The icon sidebar, with `persona` set to `subscriber`, `designer` or `admin`                                         |
| `site-header.svelte`                                     | The slim header: title and one slot for actions                                                                     |
| `nav-main`, `nav-documents`, `nav-secondary`, `nav-user` | Sidebar sections                                                                                                    |
| `$lib/promotion-document.js`                             | Builds the document `PromotionFrame` renders                                                                        |
| `$lib/hooks/is-mobile.svelte.js`                         | Phone check: a tap on an inbox row goes straight to the reader                                                      |

### shadcn-svelte primitives in use (`src/lib/components/ui/`)

alert, avatar, badge, button, card, checkbox, dialog, dropdown-menu, empty, input, label, popover, resizable, scroll-area, select, separator, sheet, sidebar, skeleton, spinner, switch, table, tabs, textarea, toggle-group.

Installed but not used directly by a chosen design: breadcrumb, chart, command, drawer, input-group, sonner, toggle, tooltip. The `dashboard-01` block's `section-cards`, `chart-area-interactive` and `data-table*` files and the `/dashboard-01` reference page are also unused by the chosen designs. Remove them in Phase 2 unless a screen needs them.

### Design parts to carry into the app

| Area       | Parts (under `designs/<group>/parts/`)                                                                        | Becomes                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Shells     | `02-inbox/inbox-shell`, `06-studio-lists/studio-shell`, `09-admin/admin-shell`                                | The three route-group layouts                                 |
| Inbox      | `02-inbox/reader`, `04-search-subscriptions/result-rows`                                                      | Promotion sheet and table rows                                |
| Reader     | `03-reader/links`, `03-reader/reader-nav`                                                                     | Reader routes; folder and position travel in the URL          |
| Publishers | `04-search-subscriptions/publisher-avatar`, `confirm-dialog`                                                  | Avatar with verified mark; follow and unfollow consent dialog |
| States     | `05-inbox-states/states.ts`, `skeleton-table`, `reader-skeleton`, `reader-chrome`                             | Empty, loading and error wording and layouts                  |
| Studio     | `06-studio-lists/status-badge`, `promotion-actions`, `template-thumb`                                         | Status badge, one primary action per status, live thumbnails  |
| Editor     | `07-studio-editor/code-panel`, `checks`, `history`, `save-status`, `conflict-banner`                          | Editor screen pieces                                          |
| Publishing | `08-studio-publish/when-choice`, `audience-line`, `test-send`, `confirm-text`, `campaign-status`              | The Publish panel's states                                    |
| Admin      | `09-admin/admin-badge`, `subject-action`, `publisher-detail`, `subject-sheet`, `reason-dialog`, `audit-lines` | Admin screen pieces                                           |
| Onboarding | `10-auth-onboarding/brand`, `persona-choice`, `persona-continue`, `application-form`, `application-sent`      | Onboarding routes                                             |

Shared wording lives in these files and should move with them: `followConsent` and `unfollowNote` (04), `states.ts` (05), `primaryAction` (06), `consequences` and the suspend / takedown reasons (09), `reviewSteps` (10).

### Design-only, not carried over

- State classes that hold mock behaviour: `inbox-state`, `publishers-state`, `editor-state`, `publish-flow`, `admin-state`, `auth-flow`. Their shape is a guide for the Convex functions.
- Review controls: `state-picker`, both `stage-picker` files, `surface-tabs`, `studio-tabs`, and `08-studio-publish/editor-backdrop`.
- `10-auth-onboarding/clerk-stand-in`, replaced by Clerk's own components.
- Everything in `designs/mock/`.
- The unchosen options. They were not part of the review pass.

## Carried forward from the design phase

No design decision is open for an MVP screen. These follow-ups are tracked as issues:

- [#99](https://github.com/Cancey-Dejean/email-mark/issues/99) — Storybook stories for composite components (Phase 2)
- [#100](https://github.com/Cancey-Dejean/email-mark/issues/100) — keyboard focus when onboarding changes step (Phase 2)
- [#101](https://github.com/Cancey-Dejean/email-mark/issues/101) — launch wording: follow consent and publisher review time (Phase 6)
- [#102](https://github.com/Cancey-Dejean/email-mark/issues/102) — remove unused `dashboard-01` block files (Phase 2)

Also noted in `references.md` for the build: restoring inbox scroll position and focus on Back (03), joining the editor's Publish panel to the publish flow (07, 08), and whether the admin sidebar keeps a Promotions link (09).

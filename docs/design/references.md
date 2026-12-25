# Design references

Log of the design gate described in [PLAN.md](../PLAN.md#design-gate-applies-to-all-ui-work). One entry per screen group, added before that group is built in the app.

For each screen group the agent researches Mobbin through the Mobbin MCP, builds three options in React and shadcn/ui under [`designs/`](../../designs/) (viewed at `/design` with `vp run dev`), and the product owner picks one or a mix.

## Entry template

### <nn> — <Screen group>

- **Date:**
- **Options:**
  1. [`designs/<nn-screen-group>/option-1.tsx`](../../designs/) — one-line description
     - Mobbin: [App — screen](mobbin-url) — what was taken from it
  2. [`designs/<nn-screen-group>/option-2.tsx`](../../designs/) — …
     - Mobbin: [App — screen](mobbin-url) — …
  3. [`designs/<nn-screen-group>/option-3.tsx`](../../designs/) — …
     - Mobbin: [App — screen](mobbin-url) — …
- **Pick:** (one option, or a mix such as "layout of 1, list rows of 2")
- **Reason:**

## Entries

### 01 — Overall direction

- **Date:** 2026-10-10
- **Options:**
  1. [`designs/01-overall-direction/option-1.tsx`](../../designs/01-overall-direction/option-1.tsx) — Workhorse inbox: neutral, dense, folder sidebar, one-line rows grouped by date, reading pane on the right
     - Mobbin: [Notion Mail — inbox with reading pane](https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf) — three-region layout, single-line rows, slide-in reading pane
     - Mobbin: [Superhuman Mail — inbox](https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2) — date-grouped list, sender column ahead of subject, low chrome
  2. [`designs/01-overall-direction/option-2.tsx`](../../designs/01-overall-direction/option-2.tsx) — Editorial feed: warm paper tone, serif headlines, one centred column of roomy rows with thumbnails
     - Mobbin: [Substack — subscriptions](https://mobbin.com/screens/a73e691c-0ab5-4bfd-b0b6-7e4323728b03) — slim sidebar, publication-first rows, thumbnail, unread dot, filter tabs
     - Mobbin: [Hashnode — reading history](https://mobbin.com/screens/5bb91bec-6f5a-40ab-a791-353c0c742fe3) — avatar line above the headline, bookmark on the row
  3. [`designs/01-overall-direction/option-3.tsx`](../../designs/01-overall-direction/option-3.tsx) — Showcase inbox: dark canvas, image-led cards, opened promotion on a large rounded stage
     - Mobbin: [Givingli — inbox](https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76) — icon-and-label rail, edge-to-edge pane, floating pill controls
     - Mobbin: [Matter — home](https://mobbin.com/screens/2214f7f4-9b62-422f-af70-66977abd72ea) — image-forward cards with overlaid titles
- **Pick:** Option 1, with the icon sidebar of option 3. Built as: [`designs/01-overall-direction/chosen.tsx`](../../designs/01-overall-direction/chosen.tsx)
- **Reason:** Owner's choice — the familiar, dense inbox of option 1, with option 3's narrow icon rail replacing the full text sidebar.
- **Consequences of the mix:** built on the shadcn/ui `dashboard-01` block, with its sidebar collapsed to icons by default. Collapsed, it shows icons with tooltips for Inbox, Unread, Favorites, Archive and Discover, with Subscriptions, Settings, Help and the account menu at the bottom; search and filters sit in the header. It can expand to the full sidebar, which brings back labels, counts and the publisher list.

### 02 — Inbox with folders, list and reading pane

- **Date:** 2026-10-10
- **Options:**
  1. [`designs/02-inbox/option-1.tsx`](../../designs/02-inbox/option-1.tsx) — Compact rows with hover actions: one-line rows, star on every row, quick actions on hover, resizable reading pane
     - Mobbin: [Superhuman Mail — starred list](https://mobbin.com/screens/8df679bd-12c9-4357-ae31-9782d80ac83f) — one-line rows grouped by date; quick actions replace the date on hover
     - Mobbin: [Proton — inbox](https://mobbin.com/screens/a6838f9e-79d2-427c-bb4a-35e7e932d55c) — star toggle at the start of every row; filter chips above the list
  2. [`designs/02-inbox/option-2.tsx`](../../designs/02-inbox/option-2.tsx) — Two-line cards with folder tabs: narrow column of avatar-led cards, most width to the promotion
     - Mobbin: [Front — inbox](https://mobbin.com/screens/a25fd5f3-a74a-4abc-b5f5-11b38cb684fa) — narrow column of two-line cards with tabs above, wide open message
     - Mobbin: [Cloaked — inbox](https://mobbin.com/screens/081f50d8-6969-47f6-9483-e94a95c3d3ef) — avatar-led cards grouped by day
  3. [`designs/02-inbox/option-3.tsx`](../../designs/02-inbox/option-3.tsx) — Table with bulk actions, message in a sheet: full-width table with checkboxes; a promotion opens in a side sheet
     - Mobbin: [Pipedrive — mail](https://mobbin.com/screens/ef1079dc-0645-4bab-a9f4-eb26868e75b5) — full-width mail table with checkboxes and a bulk toolbar with a selected count
     - Mobbin: [Skiff — inbox](https://mobbin.com/screens/1c56a7f4-a30a-4398-9376-73f9b76cff43) — avatar and verified mark beside the sender, unread dot before the subject
- **Pick:** Option 3, as built.
- **Reason:** Owner's choice.
- **Consequences:** the inbox has no always-visible reading pane. This replaces the list / reading-pane split shown in the 01 overall-direction mockup; the shell, sidebar and density from 01 are unchanged. A promotion opens in a sheet over the table, so the "docked pane" in the plan's dual-view contract is this sheet, and Expand still leads to the immersive view (issue 18). Folder tabs give way to the bulk toolbar while rows are selected. Below the `md` breakpoint the Publisher and Received columns fold into the Promotion cell.

### 03 — Immersive reader and mobile reading flow

- **Date:** 2026-10-10
- **Options:**
  1. [`designs/03-reader/option-1.tsx`](../../designs/03-reader/option-1.tsx) — Top bar reader: slim bar with back, publisher, actions and paging; promotion fills the rest; on phones the actions move to a bottom bar
     - Mobbin: [Substack — web reader](https://mobbin.com/screens/748e369a-1f0e-444f-a010-dd66dafd23bb) — slim bar with the way out on the left, publication, actions and previous / next
     - Mobbin: [Microsoft Outlook (iOS) — message](https://mobbin.com/screens/3502aa8b-f0ab-4d42-806a-b4aa94adfee7) — back at the top, message actions in a bottom bar
  2. [`designs/03-reader/option-2.tsx`](../../designs/03-reader/option-2.tsx) — Edge to edge with floating controls: promotion owns the whole screen; back, actions and paging float above it
     - Mobbin: [Obvious — presentation](https://mobbin.com/screens/96f27d01-4ea9-47f4-bc24-559c3ae4e4da) — floating pill for previous, position and next
     - Mobbin: [Notion Mail (iOS) — message](https://mobbin.com/screens/59484aa7-87e2-4e90-bf30-306960344463) — circular floating back button, floating action pills
     - Mobbin: [Apple Mail (iOS) — message](https://mobbin.com/screens/523cc9d8-8627-4ca4-9fc0-8010e11dbfd1) — floating previous / next pair
  3. [`designs/03-reader/option-3.tsx`](../../designs/03-reader/option-3.tsx) — Stage with a side rail: promotion as a centred page on a quiet canvas, actions in a rail beside it
     - Mobbin: [Mistral AI — document](https://mobbin.com/screens/bcb01f7b-a499-4958-8b20-db03ff2062c1) — centred page, close and title top left, tool rail at the right
     - Mobbin: [Matter — reader](https://mobbin.com/screens/93dc0dbd-a31c-4720-ae35-43112a852628) — icon-only actions in the margin
- **Pick:** Option 1, as built.
- **Reason:** Owner's choice. It keeps the publisher's identity and the way back visible at all times without covering or shrinking the promotion.
- **Flow decided with this pick:**
  - **Tablet and desktop:** a row in the inbox opens the promotion in the side sheet; Expand in the sheet opens this reader.
  - **Phones (below `md`):** a tap on a row skips the sheet and opens this reader directly.
  - **Same promotion everywhere:** sheet and reader render the same promotion through `PromotionFrame`.
  - **Back keeps the filter:** the open promotion and the current folder travel in the URL (`?id=`, `?folder=`), so Back to Inbox returns to the folder the reader came from and previous / next page within it.
- **Left for the app build (Phase 3):** restoring the list's scroll position and returning keyboard focus to the originating row on Back. Both need real routes (`/inbox/[deliveryId]` and `/expand`) and saved scroll state (Next.js App Router); the designs here are separate pages with local state.

### 04 — Search, filters, subscriptions and discover

- **Date:** 2026-10-10
- **Options:** each option covers all three surfaces (inbox search and filters, Subscriptions, Discover).
  1. [`designs/04-search-subscriptions/option-1.tsx`](../../designs/04-search-subscriptions/option-1.tsx) — Filter chips, toggle list, card grid: search with removable filter chips; subscriptions as switches; discover as cards with a confirmation dialog
     - Mobbin: [Notion Mail — filtered inbox](https://mobbin.com/screens/6a74e906-9ac9-49ca-bc5b-a9f614532f3a) — active filters as removable chips above the list
     - Mobbin: [Amazon — email subscriptions](https://mobbin.com/screens/8039c073-9a1d-467f-87d7-2dfeee9a4754) — rows with frequency and an on / off switch
     - Mobbin: [Kit — discover creators](https://mobbin.com/screens/87858c1b-f700-4c71-b9d3-967410d553a3) — grid of cards with avatar, name and description
  2. [`designs/04-search-subscriptions/option-2.tsx`](../../designs/04-search-subscriptions/option-2.tsx) — Command palette, table, featured banners: search in a ⌘K palette; subscriptions as a table with Unfollow; discover as artwork-led cards with consent inline
     - Mobbin: [Vapi — command palette](https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b) — palette with grouped results
     - Mobbin: [Proton — email subscriptions](https://mobbin.com/screens/cc534947-6feb-48d4-8128-bd982d353602) — one dense list with how often each sends
     - Mobbin: [Ghost — explore](https://mobbin.com/screens/4fec3d09-bcaf-430e-8a46-fe488ed2eb51) — large featured cards led by artwork
  3. [`designs/04-search-subscriptions/option-3.tsx`](../../designs/04-search-subscriptions/option-3.tsx) — One publishers hub with profiles: one search field with a Promotions / Publishers toggle; following and suggested in one list with a profile beside it
     - Mobbin: [Contra — discover](https://mobbin.com/screens/6f8b6384-bc09-46b6-b106-797bc7d433a0) — one wide search field with a scope toggle
     - Mobbin: [Front — search](https://mobbin.com/screens/c6ee2604-e9d3-4109-ab3f-3c1cfbc95a17) — list on the left, detail beside it
     - Mobbin: [Maze — email preferences](https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9) — preferences grouped under headings with explanations
- **Pick:** Option 1, as built.
- **Reason:** Owner's choice.
- **What this settles:**
  - **Search and filters** live above the inbox table: a search field, dashed filter buttons (Publisher, Unread), active filters as removable chips, Clear all, and a live result count. Search covers archived promotions too and labels them.
  - **Subscriptions** is a list of switches. Switching a publisher off unfollows immediately with no dialog; the row stays so it can be switched back on. The explanation of what unfollowing does sits above the list.
  - **Discover** is a card grid filtered by category. Follow always goes through a confirmation dialog that states the consent, and the same wording is used wherever a follow happens (`followConsent` in `parts/publishers-state.ts`).
  - The Search / Subscriptions / Discover tabs in the design's header only stand in for the sidebar's Inbox, Subscriptions and Discover links.
- **Consent wording reviewed on 2026-11-01 (#101):** the follow text stands as written. To keep its promise that publishers never see who their followers are, the owner chose to limit promotion images to ones uploaded to Unicorn Email (ADR-002). It was reviewed against the draft `docs/privacy-policy.md`, which still needs legal review.

### 05 — Empty, loading and error states

- **Date:** 2026-10-10
- **States covered:** empty inbox, empty folder, no search results, inbox loading, inbox error, reader loading, reader error, promotion removed. Wording is shared by every option (`designs/05-inbox-states/parts/states.ts`); the options differ only in presentation. Open a state directly with `?state=<key>`.
- **Options:**
  1. [`designs/05-inbox-states/option-1.tsx`](../../designs/05-inbox-states/option-1.tsx) — Icon, one line, one action: every state is a centred icon, title, one line of help and a single button
     - Mobbin: [Instagram — messages empty](https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e) — centred icon, short title, one line, one button
     - Mobbin: [Skiff — unable to load](https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4) — errors in the same layout with a quieter second action
  2. [`designs/05-inbox-states/option-2.tsx`](../../designs/05-inbox-states/option-2.tsx) — Suggest the next step: each state puts its fix on screen
     - Mobbin: [GoFundMe — no notifications](https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0) — empty state followed by a suggested list with Follow buttons
     - Mobbin: [Curater — not following anyone](https://mobbin.com/screens/c35ff1b5-2d0c-4504-ae84-1f954dbae662) — icon, title and explanation above suggestions
     - Mobbin: [PayPal — something went wrong](https://mobbin.com/screens/71044211-2f4a-4b72-a66f-867a5ea94b35) — error with a reference to quote
  3. [`designs/05-inbox-states/option-3.tsx`](../../designs/05-inbox-states/option-3.tsx) — Stay in place: tabs and column headings stay; messages sit where rows would start; errors are a banner
     - Mobbin: [Pin — no conversations](https://mobbin.com/screens/98cd8c88-3c85-4adc-9135-decb672479c9) — message top left where content starts
     - Mobbin: [Front — empty inbox](https://mobbin.com/screens/3d94bfd1-8132-4d90-94dc-7b3b05be77bb) — surrounding structure stays visible
     - Mobbin: [Typeform — something went wrong](https://mobbin.com/screens/5794c9e8-ca65-40a4-b2d3-8ed618245921) — left-aligned error with two ways forward
- **Pick:** Option 1 as the base, with option 2's treatment for the empty inbox only. Built as: [`designs/05-inbox-states/chosen.tsx`](../../designs/05-inbox-states/chosen.tsx)
- **Reason:** Owner's choice. The empty inbox is what every new subscriber sees first, so it gets the suggestions; the other states stay calm.
- **Details of the mix:**
  - The empty inbox lists up to four suggested publishers with Follow buttons and a link to Discover. Follow opens the same confirmation dialog as Discover (04), so consent is stated here too. A followed publisher leaves the list.
  - Loading uses skeleton rows shaped like the inbox table, and a skeleton shaped like a promotion in the reader.
  - Errors use the same centred layout with `role="alert"`, a primary action and a quieter link.
  - "Promotion removed" is shown when a reader opens a promotion that moderation has taken down.

### 06 — Studio: dashboard, templates and promotions lists

- **Date:** 2026-10-10
- **Options:** each option covers the Dashboard, Promotions and Templates surfaces.
  1. [`designs/06-studio-lists/option-1.tsx`](../../designs/06-studio-lists/option-1.tsx) — Stat cards and tables: the dashboard block's stat cards, then tables with status tabs
     - Mobbin: [HubSpot — marketing email](https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83) — status tabs across the top of the table, search beneath
     - Mobbin: [Outseta — email broadcasts](https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817) — plain table with a status badge column
  2. [`designs/06-studio-lists/option-2.tsx`](../../designs/06-studio-lists/option-2.tsx) — Pipeline board and template gallery: one column per status; templates as a thumbnail grid
     - Mobbin: [Strut — board](https://mobbin.com/screens/7696b0fd-e7eb-490d-9027-85ea7b6d522f) — one column per stage with a count
     - Mobbin: [Buffer — ideas board](https://mobbin.com/screens/ce57e680-83b0-4808-9a98-10bf5fc89490) — cards led by a preview
     - Mobbin: [HoneyBook — my templates](https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a) — thumbnail grid with a menu under each
  3. [`designs/06-studio-lists/option-3.tsx`](../../designs/06-studio-lists/option-3.tsx) — What needs you, then everything else: lists grouped by urgency with the next step on every row
     - Mobbin: [Customer.io — campaigns](https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2) — each row states its next step
     - Mobbin: [Eventbrite — email campaigns](https://mobbin.com/screens/34fb18b7-439b-4329-bab0-a7044bc68fa1) — summary strip above rows with thumbnails
     - Mobbin: [Kit — choose your template](https://mobbin.com/screens/5a10bd07-3ec4-453c-b116-ca44f915d63e) — large preview with two clear buttons
- **Pick:** a mix — option 3's dashboard, option 1's Promotions table, option 2's Templates gallery. Built as: [`designs/06-studio-lists/chosen.tsx`](../../designs/06-studio-lists/chosen.tsx)
- **Reason:** Owner's choice. Urgency on the dashboard, density in the promotions list, and looks for templates.
- **What this settles:**
  - **Dashboard** has three lists: Needs you (failed, paused), Going out (publishing, scheduled), Pick up where you left off (drafts). Published promotions are not on the dashboard; a link leads to the full list. No stat cards or charts.
  - **Every status has one primary action**, shown as the row's button: Edit, Reschedule, Pause, View results, Resume, Fix and retry (`primaryAction` in `parts/promotion-actions.tsx`).
  - **Status is always an icon and a word**, never colour alone (`parts/status-badge.tsx`).
  - **Promotions** is one table with a tab per status and search.
  - **Templates** is a gallery; Duplicate lives in each card's menu rather than as a visible button.
  - **Template thumbnails are live**: the real template rendered through `PromotionFrame` and scaled down.
  - Numbers shown to the publisher are aggregates only (followers, delivered).
- **Sidebar:** `AppSidebar` now takes a `persona` (`subscriber` or `designer`); the studio uses Dashboard, Promotions, Templates, Assets and Audience.

### 07 — Studio: code editor with live preview and prepublish checks

- **Date:** 2026-10-10
- **Options:** all four share one set of working parts (a CodeMirror editor, live preview through `PromotionFrame`, checks computed from the draft, details, revision history, autosave status, edit-conflict banner) and differ in layout.
  1. [`designs/07-studio-editor/option-1.tsx`](../../designs/07-studio-editor/option-1.tsx) — Side by side, checks in a bottom panel
     - Mobbin: [Codecademy — workspace](https://mobbin.com/screens/e2b573e0-cea5-439f-9c34-33a811e05340) — file tabs above the code, rendered page on the right
     - Mobbin: [Customer.io — message editor](https://mobbin.com/screens/3dee539c-7dd1-454f-a48a-01b54af3ef03) — last saved beside the name; a control in the bar opens the problems
  2. [`designs/07-studio-editor/option-2.tsx`](../../designs/07-studio-editor/option-2.tsx) — Code, preview and an inspector
     - Mobbin: [AutoSend — template editor](https://mobbin.com/screens/d2d09f6f-8c93-4ee3-a969-a77f8733ec50) — properties column down the right edge
     - Mobbin: [Base44 — code and preview](https://mobbin.com/screens/d632edff-b5fd-4be3-ab76-0d5f61721f5b) — two titled panes with their own toolbars
  3. [`designs/07-studio-editor/option-3.tsx`](../../designs/07-studio-editor/option-3.tsx) — One thing at a time, checks at publish
     - Mobbin: [Bolt.new — workspace](https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28) — Code / Preview switch
     - Mobbin: [Klaviyo — template editor](https://mobbin.com/screens/f7e23172-ac84-4f27-9370-c0631b683457) — device toggle centred above the preview
     - Mobbin: [Lovable — publish panel](https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de) — Publish opens a panel with the scan result
  4. [`designs/07-studio-editor/option-4.tsx`](../../designs/07-studio-editor/option-4.tsx) — Clean canvas: one slim bar, the code, and a large rounded preview; subject, preheader and checks in the Publish panel. Added after the owner's feedback on options 1–3.
     - Mobbin: [Lovable — publish panel](https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de) — one slim bar, a pill of view toggles, a rounded preview canvas, and a Publish panel with the scan result
     - Mobbin: [Bolt.new — workspace](https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28) — Code and Preview as toggles
- **Pick:** Option 4, as built.
- **Reason:** Owner's words: "I like the Lovable layout because it's clean. There's a lot going on the page of all of the design examples." Options 1–3 kept panels, tab strips and per-pane toolbars permanently on screen.
- **What this settles:**
  - **Visible by default:** back, the name, history, Code / Preview toggles, one width control, save status, Publish, the code and the preview. Nothing else.
  - **Publish panel:** subject, preheader, one Checks row with a count badge, then Review checks and Continue. Continue is disabled while any check must be fixed or the draft is unsaved.
  - **Name menu:** rename, duplicate, Use Tailwind CSS.
  - **History:** a side sheet from the history button.
  - **Width:** one dropdown (Pane, Immersive, Tablet, Mobile, Custom) that changes the frame's container width, not a zoom.
  - **Checks have three levels**, each an icon and a label: Must fix, Worth fixing, Passed.
  - **Save states:** Saving, Saved, edit conflict (banner offering Compare, Load theirs, Keep mine; nothing is overwritten silently), and can't save (the reason shown above the code).
- **Known trade-off:** problems are not visible while typing; they appear when Publish is opened. Accepted by the owner with the pick.
- **Design principle from this pick, for remaining screens:** little on screen at once, the main content dominant, secondary things one click away.
- **Not wired in the design:** "Go to line" links, Restore and Preview in history, Rename, and live Tailwind compilation (Phase 4).
- **Changed when built (#42, approved by the owner on 2026-10-25):**
  - **Save this version** sits at the top of the History sheet: a note and a Save button. Autosave keeps the working copy but adds nothing to the history, and option 4 had no other way to save a named revision. "Fine for now"; it can move when the Publish panel is joined (Phase 5).
  - Phones start with the code alone instead of side by side, and the save state shows as its icon only, so the name keeps its room.
  - Syntax problems are underlined in the code while typing. This is validation, not the prepublish checks, which still appear only in the Publish panel (#47).
- **Changed when built (#45, approved by the owner on 2026-10-25):**
  - **Pane is 637 px, not 640.** The preset exists to show the promotion at the reading pane's width, and the pane's frame measures 637 px (the 672 px sheet less its edge, padding and the frame's border). `e2e/inbox.spec.ts` measures it so the two stay in step.
  - **One scroll bar (owner, 2026-12-25):** the preview never scrolls sideways. A preset wider than the room beside the sidebars is scaled down to fit, still laid out at its own width, and a phone's preview fills the screen.
  - Choosing a preset closes the menu; choosing Custom keeps it open on its width field. The width control is hidden while the preview is, and on phones it shows the preset's icon only.
- **Changed with the Assets pick (11, #46, approved by the owner on 2026-10-25):** an Images button joins the bar, opening the Images panel from design 11, option 3.
- **Built in #47, the prepublish checks (approved by the owner on 2026-10-25):**
  - **The Publish panel holds the checks**, as designed: one Checks row with a count badge, Review checks to open them, and the three levels Must fix, Worth fixing and Passed. Each result lists its places as **Go to HTML line n** links, which select the offending text in the code (showing the code if it was hidden). Subject, preheader and what Continue leads to come with publishing (Phase 5, design 08); until then Continue stays disabled with a line saying why.
  - **On phones the width control is hidden**: the bar had grown to Images, the save state and Publish, and the name had no room left. A phone's preview is about as narrow as the narrowest preset anyway.
- **Built in #43:**
  - **Use Tailwind CSS** in the name menu adds `@import "tailwindcss";` to the top of the CSS, or removes it. The import is what turns Tailwind on, as in any Tailwind v4 project, so history, edit conflicts and copies carry the setting with the CSS.
  - Tailwind's problems (`@plugin`, `@config`, other imports, an unknown class in `@apply`) are underlined in the CSS while typing, like the syntax problems from #42. While the CSS doesn't compile, the preview keeps the last version that did.
- **Layout replaced:** 2026-12-25, at the owner's request, with shadcn's [`sidebar-15`](https://ui.shadcn.com/blocks/sidebar#sidebar-15) block: the code in a left sidebar (resizable), the preview in the middle, the components (design 29) in a right sidebar. Only the block's structure is used, not its sample calendars and menus. The bar's controls and the Publish panel are still option 4's.

### 08 — Studio: audience, schedule, publish confirmation and campaign status

- **Date:** 2026-10-10
- **Options:** all three share the same steps and wording (`designs/08-studio-publish/parts/`) and differ in where publishing happens. Open any point with `?stage=<setup|confirm|scheduled|publishing|published|paused|failed>`.
  1. [`designs/08-studio-publish/option-1.tsx`](../../designs/08-studio-publish/option-1.tsx) — One dialog over the editor: when, who, confirm, then status in the same place
     - Mobbin: [Klaviyo — schedule or send](https://mobbin.com/screens/48b842e4-bad4-4daf-ab38-9262a5cdaa61) — one dialog with the two choices as cards
     - Mobbin: [Eventbrite — send confirmation](https://mobbin.com/screens/c659ef6e-f76b-4dfc-8f07-34b10072b6e8) — one sentence stating how many people get it
     - Mobbin: [Posh — sending](https://mobbin.com/screens/d759b037-9cd4-4846-ac37-8c3e5b739297) — progress in the same surface; you may leave
  2. [`designs/08-studio-publish/option-2.tsx`](../../designs/08-studio-publish/option-2.tsx) — One short page: who gets it, when, one button; then the page becomes the status
     - Mobbin: [Mailchimp — send time](https://mobbin.com/screens/21b6b0ef-7496-4013-ab72-6d7bfea352b5) — plainly-titled sections with the preview beside
     - Mobbin: [Customer.io — review](https://mobbin.com/screens/1bf2ba3d-44c9-4580-b59e-ced6656114ba) — review reads top to bottom
     - Mobbin: [Podia — sending](https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2) — one status card with the count sent
  3. [`designs/08-studio-publish/option-3.tsx`](../../designs/08-studio-publish/option-3.tsx) — Stay in the editor: the Publish panel carries on through when, confirm and status
     - Mobbin: [Lovable — publish panel](https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de) — everything about publishing in the panel under the button
     - Mobbin: [Wix — campaign queued](https://mobbin.com/screens/b778c7a8-0471-432c-b25e-8cdf0d10576d) — a short plain message once queued
     - Mobbin: [Podia — sending](https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2) — sent count as x of y beside the status
- **Pick:** Option 3, as built.
- **Reason:** Owner's choice. It continues the Publish panel picked for the editor (07), so a promotion goes from draft to delivered without leaving the screen.
- **What this settles:**
  - **The Publish panel has three states after the editor's own:** when (Now or Later, date and time only for Later; the audience line; a test-send link), confirm, and status.
  - **Audience is one total**, with a note that it is counted again when the promotion goes out. No names or lists anywhere.
  - **Confirmation states what cannot be undone:** delivered copies cannot be changed or taken back; the rest can be paused. The button's label is the action ("Publish now" or "Schedule").
  - **Status** covers scheduled, publishing (with progress), published, paused and failed, each with one primary action taken from `primaryAction` (06). Failed is announced as an alert and says nothing was delivered and why.
  - **With the panel closed**, a single line under the bar shows the status and delivered count.
- **Joining it to the editor (07) in the app:** the editor panel's Continue button leads to the "when" state of the same panel.
- **Built in #48, publishing (approved by the owner on 2026-10-25):**
  - **Continue** leads to the "when" state once nothing must be fixed, the draft is saved and there is a subject. The subject starts from the last published one, or the promotion's title. Closing the panel goes back to its start, which is the way back from "when"; confirm has Back.
  - **Later is shown but disabled**, with "Scheduling for later comes next.", until scheduling (#51). The test send arrives with #50.
  - **Publishing has no button** until Pause comes with #51; it shows progress and that you can leave.
  - **Published offers Publish changes** in place of View results, and only when the draft has changed since that send: it starts the panel over to publish the next revision. (Replaced by the choice in 37.) Back to promotions stays. View results waits for a results page.
  - **A gallery template's panel** keeps its checks, with no subject or preheader, and says to start a promotion from it to publish.
- **Built in #49, failed sends (approved by the owner on 2026-10-25):**
  - **Failed offers Try again** in place of Fix and retry: the revision is frozen, so there is nothing to fix in the send itself. Try again resumes it where it stopped, and nobody gets it twice. Back to promotions stays.
  - **It says what reached whom:** "Nothing was delivered." or "6,100 of 12,480 followers got it before it stopped.", and that trying again sends it only to the rest. It is announced as an alert, as designed; the reason stays in the logs.
- **Built in #50, the test send and audience (approved by the owner on 2026-10-25):**
  - **Send a test to my inbox first** sits in the "when" state, as designed, and sends the draft as it would be published (checked and sanitized on the server) to the sender's own inbox only. Then: "Test sent to your own inbox."
  - **In the inbox a test is labelled Test**: an outlined badge before the subject in the list, the reading pane and the full-screen reader. It is otherwise an ordinary delivery, and in no campaign's counts.
  - **The audience stays one total**, as designed.
- **Built in #51, scheduling, pause and stop (approved by the owner on 2026-10-25):**
  - **Later is on**, as designed: date and time, in the viewer's own time zone by name; Continue says so when the time is less than a minute away. Confirm reads "Schedule for … ?" and its button is Schedule. This replaces #48's disabled Later.
  - **Status follows design 08**: Scheduled has Reschedule (back to "when", Later and the time filled in; no test send, as what goes out was frozen when scheduled) and Cancel schedule; Publishing has Pause; Paused has Resume and Stop for good. The line under the bar reads "Goes out …" while scheduled.
  - **After Cancel schedule or Stop for good** the panel starts over at Publish, with one line on top: "The scheduled send was cancelled." or "Stopped after x of y were delivered." The studio lists show Published if anyone got it, otherwise as before.
  - **Rate limit**: 10 publishes or schedules per publisher in any 24 hours, and 20 test sends per member an hour, each refused with when the next is allowed: "Your publisher has published 10 times in the last 24 hours. You can publish again today at 3:40 PM."

### 09 — Admin: publishers, takedown and audit log

- **Date:** 2026-10-10
- **Options:** all three share the same behaviour (`designs/09-admin/parts/`) and differ in how the admin gets around. Open the confirmation directly with `?confirm=<suspend|remove>`.
  1. [`designs/09-admin/option-1.tsx`](../../designs/09-admin/option-1.tsx) — Three plain tables: publishers, promotions and the audit log, each row ending in its one action
     - Mobbin: [Clerk — organization members](https://mobbin.com/screens/2e057059-0646-43b4-996c-75766cc0fd85) — a bare table of avatar-and-name rows with the control at the end of each
     - Mobbin: [Docusign — users](https://mobbin.com/screens/37a797e3-7d53-4362-9be0-5bc44b245773) — status badge column and one action button per row
     - Mobbin: [PlanetScale — audit log](https://mobbin.com/screens/8af442b9-2a21-43a6-a2b5-5b2ff3fbc79d) — read-only table of who, a plain sentence, and when
     - Mobbin: [Lindy — delete account](https://mobbin.com/screens/44734cf5-29c5-4667-b1da-a3a3b70bef93) — destructive dialog that says what happens and asks for a reason from a list
  2. [`designs/09-admin/option-2.tsx`](../../designs/09-admin/option-2.tsx) — One publisher at a time: publishers down the left, waiting ones first; the chosen one beside it with its action, promotions and history
     - Mobbin: [Reddit — mod queue](https://mobbin.com/screens/ef1ae11f-e221-43cf-84d4-a723ad7ae8c0) — queue on the left, the chosen item beside it with Approve at its top
     - Mobbin: [Stripe — events](https://mobbin.com/screens/5423e185-8374-4b6c-a4a0-2d3ae9adc1d0) — quiet one-line rows under small headings, details on the right
     - Mobbin: [Reddit — removal reason](https://mobbin.com/screens/eea4f845-25fa-4742-a7b8-a17679e18719) — removal asks for a reason from a list plus a note, and says it is logged
  3. [`designs/09-admin/option-3.tsx`](../../designs/09-admin/option-3.tsx) — The log is the page: who is waiting, then the audit log by day; anything else found by name in a palette
     - Mobbin: [Toggl Track — audit log](https://mobbin.com/screens/2deef352-1f6b-4757-a4c9-dcce106b0e6a) — log grouped under day headings
     - Mobbin: [7shifts — activity log](https://mobbin.com/screens/8b845427-b403-4eb7-87c9-aa771a00d378) — each event as one sentence, person first
     - Mobbin: [Vapi — command palette](https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b) — palette with grouped results
     - Mobbin: [Fresha — disable confirmation](https://mobbin.com/screens/849061eb-251c-49f8-99bc-7f4e6dda03d6) — lists what will stop, then requires a reason
- **Pick:** Option 2, as built.
- **Reason:** Owner's choice.
- **What this settles:**
  - **Publishers is the admin's home.** The list is grouped into Waiting for approval and Everyone else; a suspended publisher carries an icon. On phones the list and the publisher take turns.
  - **Each status has one action:** Approve (waiting), Suspend (approved), Reinstate (suspended); Take down or Restore on each promotion (`parts/subject-action.tsx`).
  - **Suspend and Take down need a reason.** One dialog states what happens, and its button stays disabled until a reason is chosen; "Other" also needs a note (`parts/reason-dialog.tsx`). Approve, Reinstate and Restore happen at once.
  - **Promotions are reached through their publisher.** A promotion opens in a side sheet, rendered through `PromotionFrame` as subscribers see it, with its action beside it.
  - **The audit log is read-only** and one click away in a sheet; each publisher also shows its own history. Every action writes a line with who, what, the reason and when.
  - Status is always an icon and a word (`parts/admin-badge.tsx`).
- **Sidebar:** `AppSidebar` takes `persona="admin"` with Publishers, Promotions and Audit log. With this pick there is no separate Promotions page; whether the sidebar keeps that link is decided when the admin is built (Phase 6).
- **Not in the issue, shown in the mock:** report counts on promotions, anticipating the subscriber report action in Phase 6.
- **Built in #53, approve and suspend (awaiting the owner's approval):**
  - **The sidebar keeps one Admin link**, to Publishers, as the shell already had it; there is no separate Promotions page with this pick.
  - **Promotions are listed but have no action yet.** Take down, Restore and the promotion sheet come with #54, the Audit log sheet with #55; the publisher's own History is here.
  - **Suspending cancels scheduled sends at once** and pauses one going out, as the dialog says. Reinstating doesn't bring a cancelled send back; a paused one waits for the publisher's Resume.
  - **The list and detail show only what the app has:** initials in place of artwork, the follower count, "Applied" or "Since" with the date, and the cadence and website when given.
- **Built in #185, Decline (owner's decision on 2026-11-01):** a publisher waiting has Decline beside Approve, using the same reason dialog as Suspend. The applicant sees the reason, not the note, and can apply again. It reads as suspended afterwards, and reinstating it approves it.
- **Built in #55, the audit log:**
  - **The Audit log sheet is as designed**, from a button in the header beside Reports: who, what, target, the reason and when, newest first. It adds Load more, as the log is paginated.
  - **Sensitive details are left out**, here and in a publisher's History: an actor shows by name or "An admin", never by email, and email addresses and long numbers in a note read "[redacted]". The stored event keeps the full note.
- **Built in #54, takedown and reports (report design approved by the owner on 2026-11-01; "build as proposed", no separate design group):**
  - **Take down and Restore are as designed:** on each promotion row and in the promotion sheet, through `PromotionFrame`, with the reason dialog. A reader who opens a taken-down promotion sees design 05's removed message, with no content. A scheduled send is cancelled and stays so after restoring; one going out pauses and waits for the publisher's Resume.
  - **Report, for subscribers:** a button in the reader's action row, after Mark unread, in both the pane and the immersive reader. A small dialog asks for a reason (Spam or misleading, Harmful or unsafe content, Impersonation, Other) and an optional note. Then it reads Reported and is disabled. One report per subscriber and promotion; publishers never see who reported. Test sends have no Report.
  - **Follow-ups the owner chose on 2026-11-01:** the removed message reads "It was removed by Unicorn Email's admins. You don't need to do anything.", replacing design 05's content rules wording, as a takedown can have other reasons. A taken-down promotion stays in the studio's Promotions with a Taken down badge and the admin's reason, never the note, and can only be previewed; that is how the publisher learns of it. Its status tab shows only when something is under it.
  - **Reports, for admins:** counts on promotion rows and in the sheet, as the mock showed, and a Reports button in the header, where the Audit log button goes, opening a side sheet of reported promotions, most reports first: title, publisher, count, latest reason. Each opens the promotion sheet.
- **Built in #56, rate limits and quotas (wording approved by the owner on 2026-11-01; "use as proposed", no separate design group):** a refusal says what was limited and when it is allowed again, in the words of the publish panel (08), in the place that screen already shows an error. Follow dialog (04): "You've followed 60 publishers in the last hour. You can follow another today at 3:40 PM." Report dialog: "You've sent 20 reports in the last hour. You can send another today at 3:40 PM." Uploads, in the refusal list (07): "Your publisher's image storage is full. Delete images you no longer need." and "Your publisher has uploaded 100 images in the last hour. You can upload more today at 3:40 PM." New template and New promotion dialogs (06): "You've created 60 templates and promotions in the last hour. You can create another today at 3:40 PM." Publish panel (08): "Your publisher has compiled Tailwind 100 times in the last hour. You can try again today at 3:40 PM." Autosave and named saves use the editor's existing save status, and Duplicate stays silent, as it has nowhere to show a message.

### 10 — Auth and onboarding

- **Date:** 2026-10-10
- **Screens covered:** sign in, sign up, persona choice, publisher application, application sent. All three options share the same parts and wording (`designs/10-auth-onboarding/parts/`) and differ in the page around them. Open a screen directly with `?stage=<sign-in|sign-up|persona|apply|submitted>`.
- **Options:**
  1. [`designs/10-auth-onboarding/option-1.tsx`](../../designs/10-auth-onboarding/option-1.tsx) — Centred and bare: one narrow centred column on a plain page
     - Mobbin: [ElevenLabs — sign in](https://mobbin.com/screens/454f212d-aaac-4307-b45e-df8ca4eb6248) — the name at the top of an empty page, the form alone in the middle
     - Mobbin: [Perplexity — how do you want to use it](https://mobbin.com/screens/be77de08-7011-42a4-914f-00a1368ec9c5) — the usage question as stacked rows
     - Mobbin: [Cake Equity — company details](https://mobbin.com/screens/e204e355-3374-4e66-92dc-cb3fc99af132) — a short single-column form under a plain centred heading
  2. [`designs/10-auth-onboarding/option-2.tsx`](../../designs/10-auth-onboarding/option-2.tsx) — Split, with a promotion beside it: the form in the left half, a real promotion in the right
     - Mobbin: [Clay — sign up](https://mobbin.com/screens/c8a7c270-676e-4cbd-9fb8-3e96a01022f5) — form in the left half, the product itself in the right
     - Mobbin: [fal — welcome](https://mobbin.com/screens/6b2cc39b-b142-4589-b277-1583b445f8f1) — the split carries on into the usage question, as two cards
     - Mobbin: [Wix — contact info](https://mobbin.com/screens/36826f7f-bb98-4373-a099-255e01825973) — a numbered "how it works" beside the form
  3. [`designs/10-auth-onboarding/option-3.tsx`](../../designs/10-auth-onboarding/option-3.tsx) — One card on a quiet canvas: a muted page, the name above, one card in the middle
     - Mobbin: [Visual Electric — log in](https://mobbin.com/screens/0dec82db-ab7f-4b50-b93e-ad24079f09ff) — a tinted page with the name above a single card
     - Mobbin: [Descript — what are you using it for](https://mobbin.com/screens/e36ff833-6f54-4fe6-8bb7-079993327eae) — choices as cards side by side, icon above the title
     - Mobbin: [Grammarly — about yourself](https://mobbin.com/screens/965e4e5e-731a-4408-9e18-9ff0df5ae986) — "Step 1 of 2" with a small bar
- **Pick:** Option 3, as built.
- **Reason:** Owner's choice.
- **What this settles:**
  - **These screens sit outside the dashboard shell.** The page is `bg-muted` with the Unicorn Email name above one centred card. It starts from the layout of the shadcn/ui `login-03` block, built by hand.
  - **Clerk's component sits straight on the canvas**, not inside another card, since it brings its own. The design uses a stand-in (`parts/clerk-stand-in.tsx`) sized like Clerk's card: 25rem at most and shrinking with its container. Every screen fits a 320px-wide phone without horizontal scrolling.
  - **Persona choice comes after the first sign-in:** Read promotions or Publish promotions, as two toggle buttons. Choosing to read ends onboarding; choosing to publish goes on to the application. Publishers get an inbox too, and applying later stays possible.
  - **Onboarding shows "Step n of 2"** in the card.
  - **The application asks for five things:** publisher name, category and what they will publish (required); how often and website (optional).
  - **Application sent** says what happens next and offers the inbox in the meantime.
- **Built in #185 (owner's decisions on 2026-11-01):** Application sent says "tell you here", as the app sends no email. The persona choice follows a plain sign-up at `/welcome`; a sign-up from a Follow button returns to the brand instead. Account (design 13) gains a third row, Publish on Unicorn Email: Apply to publish, then waiting for review, then the reason and Apply again if declined; it goes once they are part of a publisher.
- **Review time removed on 2026-11-01 (#101):** the owner chose to promise no figure, so the screens no longer say "two working days".
- **Not wired in the design:** the real Clerk components (Phase 2) and where "Go to my inbox" leads.

### 11 — Studio: assets

- **Date:** 2026-10-25
- **Issue:** #46. All three options share mock assets and working behaviour (`designs/11-studio-assets/parts/`): uploading with progress, a refused file with the reason, Copy `<img>` tag and URL, and Delete, refused while a published promotion shows the image.
- **Options:**
  1. [`designs/11-studio-assets/option-1.tsx`](../../designs/11-studio-assets/option-1.tsx) — Gallery: the Assets page as a grid of the images, like the Templates gallery; uploads join the front of the grid with their progress
     - Mobbin: [Customer.io — assets](https://mobbin.com/screens/f8a82b31-ca38-43a9-8322-3613a8cf0a65) — a grid of image cards with the name and size under each, Upload at the top right
     - Mobbin: [Squarespace — asset library](https://mobbin.com/screens/21d22a54-ab22-4f51-ab9c-a72e59c4f8f2) — the "…" menu on each image, Delete last
     - Mobbin: [Whop — bulk upload](https://mobbin.com/screens/80459def-95d4-4909-9e7b-8d47d7807147) — each uploading file with its own progress
  2. [`designs/11-studio-assets/option-2.tsx`](../../designs/11-studio-assets/option-2.tsx) — Table: the Assets page as a table with search, like Promotions; Copy `<img>` on every row, uploads in a corner panel
     - Mobbin: [Klaviyo — media](https://mobbin.com/screens/98251bcc-6a0d-4585-8ac8-7a3f081f9c13) — one row per image with a small thumbnail, size and type, search, Upload
     - Mobbin: [Mailchimp — my files](https://mobbin.com/screens/1080d4ea-52b4-478e-941f-9e021a06f695) — the date and size under the name, newest first
     - Mobbin: [Proton Drive — uploads](https://mobbin.com/screens/12f6528d-e78a-4540-9087-784c0baa9172) — a panel in the corner listing files as they upload
  3. [`designs/11-studio-assets/option-3.tsx`](../../designs/11-studio-assets/option-3.tsx) — Images in the editor: an Images button in the editor's bar opens a side panel with a drop zone and the images; Insert puts an `<img>` at the cursor
     - Mobbin: [HubSpot — select image](https://mobbin.com/screens/e317e224-c24c-4532-8da1-68ea4d7536e2) — an image panel over the email editor, Upload at the foot
     - Mobbin: [AutoSend — image library](https://mobbin.com/screens/b633c06d-dc0b-44a6-9e8d-f0e464a967d2) — a drop zone above the library with the formats and size limit, in a code-first email editor
     - Mobbin: [Churnkey — upload an image](https://mobbin.com/screens/78e86280-2720-49ca-84e3-b0b079ce796b) — the drop zone with a progress bar while the file uploads
- **Pick:** all three, as a mix. Built as: [`designs/11-studio-assets/chosen.tsx`](../../designs/11-studio-assets/chosen.tsx) for the Assets page, and option 3 as built for the editor.
- **Reason:** Owner's words: "I want a general gallery that gives the user the gallery view and table view. I also want the images in the editor feature as well for quick access to upload/select assets."
- **What this settles:**
  - **The Assets page** (`/studio/assets`, the sidebar's Assets) has two views of the same images, Gallery and Table, switched by a toggle beside the search. Upload is in the header; files can also be dropped on the page.
  - **Gallery** shows uploads at the front of the grid with their progress; **Table** shows them in a panel in the corner.
  - **The editor gets an Images button** in its bar, opening a side panel: a drop zone, then the images, each with Insert (an `<img>` tag at the cursor in the HTML) and the same menu as the Assets page. This adds one control to the editor's bar (07).
  - **Every image has the same menu:** Copy `<img>` tag, Copy URL, Delete. Delete asks first and says which drafts will show the image as missing; it is disabled, with the reason, while a published promotion shows it.
  - **A refused file** is named with the reason in plain words, for example "SVG isn’t supported. Export it as PNG or WebP."
- **Changed when built (#148, approved by the owner on 2026-10-25):**
  - **Upload sits in the toolbar** beside the view toggle, not in the page header, as New template does on Templates: in the app the header holds the studio links (Dashboard, Promotions, Templates, now Assets) and New promotion.
  - **Assets joins the studio links in the header**, as the app's sidebar has a single Studio entry. On phones the links scroll sideways, keeping the current one in view.
  - **After Insert, the cursor sits in the image's `alt=""`**, so the designer can describe the image straight away.

### 12 — Public brands: directory, brand page and email visibility

- **Date:** 2026-10-28
- **Issue:** #161, part of the Public brand pages epic (#169). All three options share mock brands and their public emails and working behaviour (`designs/12-public-brands/parts/`): Sign up to follow for a visitor, which asks them to make an account and brings them back following; Follow and Following once signed in; Copy link on every email; and the studio's choice of who can see a promotion, where making one public from the list asks first. Two controls at the bottom right switch the screen (`?screen=directory|brand|email|studio`) and who is looking (`?as=visitor|reader`). They are for review only. Brands with more than one email reuse their one reviewed promotion under other titles, so some miniatures repeat.
- **Shared in all three:** the sidebar for a visitor holds only Brands, with Sign in and Sign up at its foot; signed in, Brands takes Discover's place. Brand pages show only public emails, with one line saying followers also get subscribers-only ones in their inbox. Emails render through `PromotionFrame`.
- **Options:**
  1. [`designs/12-public-brands/option-1.tsx`](../../designs/12-public-brands/option-1.tsx) — A list, then the brand like an inbox: Brands as plain rows ending in Follow; a brand opens with its details and emails down the left and the chosen email in the reading pane; a shared link opens the same page with the email chosen (on phones, the email first). Studio: two radio choices.
     - Mobbin: [Record Club — users](https://mobbin.com/screens/b1f25329-c946-472e-97c9-7821665104c0) — a centred list of avatar-and-name rows, Follow at the end
     - Mobbin: [WhatsApp — find channels](https://mobbin.com/screens/ee96648f-f0c6-4623-8049-64c699b5e547) — the list on the left and what you picked filling the right
     - Mobbin: [Matter — source profile](https://mobbin.com/screens/026a6d38-6e0a-47d0-bb40-e174715d67bb) — a large avatar, the name and Follow above the source's posts
     - Mobbin: [Basecamp — who can see this](https://mobbin.com/screens/47bc6978-7b08-4431-b3b7-521fc26d9438) — two plain choices, each saying who it reaches
  2. [`designs/12-public-brands/option-2.tsx`](../../designs/12-public-brands/option-2.tsx) — A storefront of their emails: Brands as cards led by a miniature of the latest email; a brand is a profile with a gallery of email miniatures, each opening large in a dialog with Newer and Older; a shared link opens the email on a page of its own with more from the brand below. Studio: one select.
     - Mobbin: [Canva — creators](https://mobbin.com/screens/ca0799af-5e59-482b-83f4-642271f58a63) — cards led by a picture of their work, avatar overlapping, Follow under
     - Mobbin: [Kit — creator directory](https://mobbin.com/screens/bc0367fa-f5ec-47af-8f19-172a4ab4bfe6) — a card grid with filters above
     - Mobbin: [Dribbble — profile](https://mobbin.com/screens/7395c153-1745-4a68-9a8c-2ea2b38e15a4) — name, a line about them and Follow, their work as a grid below
     - Mobbin: [Squarespace — email templates](https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279) — emails as tall miniatures, the name under each
     - Mobbin: [beehiiv — email preview](https://mobbin.com/screens/a1ef764f-2406-4a18-870f-5a0b7d7a0e2b) — one email read large in a dialog
     - Mobbin: [Replit — who can access](https://mobbin.com/screens/876efe26-6482-4e4e-af8c-61cac871a8b9) — one select naming the audience and what it means
  3. [`designs/12-public-brands/option-3.tsx`](../../designs/12-public-brands/option-3.tsx) — The latest emails first: Brands leads with a row of brands to follow, then every brand's latest public emails as one feed by month; a brand is a dated list with each email opening in place; a shared link is a reading page with Newer and Older. Studio: one switch, "Show on your public brand page".
     - Mobbin: [Telescope — subscribe to curators](https://mobbin.com/screens/3e78595c-5b7f-4982-b8e0-36b53b977952) — a short row of people to subscribe to, one button each
     - Mobbin: [Substack — feed](https://mobbin.com/screens/b9d8ba56-a6af-49a0-bb86-9f267ee5674c) — posts across publications, the source above each title, a picture beside it
     - Mobbin: [Canny — changelog](https://mobbin.com/screens/7cde0c8b-5a1f-447e-ad5c-4fe0fef9f807) — the date in its own column, each entry opening in place
     - Mobbin: [Plane — publish](https://mobbin.com/screens/f6e00ee6-635c-41d4-b762-1876fc7ec11f) — publishing to the web as one switch, "anyone with the link can access"
- **Pick:** Option 1, with a search field on Brands. Built as [`designs/12-public-brands/chosen.tsx`](../../designs/12-public-brands/chosen.tsx).
- **Reason:** Owner's words: "I like option 1 but this will need a search input field as well".
- **What this settles:**
  - **Brands replaces Discover** and is open to everyone: a search field, the category chips, then plain rows (avatar, name, description, category and number of public emails) each ending in Follow, or Sign up to follow for a visitor. Search finds brands by name, description or category, together with the chosen category; with no match it says so and offers Show all brands.
  - **A brand opens like the inbox:** its details, Follow and the line for followers down the left, then its public emails; the chosen email in the reading pane beside them, with Copy link. On phones the list and the email take turns.
  - **A shared link opens the brand's page with that email chosen**; on phones the email comes first, with the way back to the brand above it.
  - **Signed out, the sidebar holds only Brands**, with Sign in and Sign up at its foot. Sign up to follow asks them to make an account and brings them back following.
  - **Studio:** the publish panel (08) gains "Who can see it?" as two radio choices, Subscribers only (the default) and Public, before confirm, and the confirm line says when it will also show on the brand page. The promotions list (06) gains a "Who can see it" column; its menu makes a promotion public, asking first, or subscribers only again.
- **Changes to chosen designs:** 08 and 06 as above, shown in option 1's studio screen and picked with it.

### 13 — Account and your data

- **Date:** 2026-11-01
- **Issue:** #57. All three options share the wording and a mock download (`designs/13-account-data/parts/`). A control at the bottom right switches between a reader and the only owner of a publisher (`?as=subscriber|owner`). It is for review only.
- **Options:**
  1. [`designs/13-account-data/option-1.tsx`](../../designs/13-account-data/option-1.tsx) — One Account page: two plain rows, each ending in its action; Delete asks in a dialog, with DELETE to type.
     - Mobbin: [Grok — your data](https://mobbin.com/screens/f8336774-2fae-41e1-a33f-3d952433b1fc) — plain rows, a title and a line on the left and one button on the right
     - Mobbin: [Greptile — delete account](https://mobbin.com/screens/9ff8bdbd-7405-45cc-967c-be2ebe409d19) — a small dialog that asks for DELETE before the button works
     - Mobbin: [Twenty — data deletion](https://mobbin.com/screens/8d785b0e-e683-4b58-b5ed-cbe0ceac1d14) — the dialog naming exactly what will go
  2. [`designs/13-account-data/option-2.tsx`](../../designs/13-account-data/option-2.tsx) — A dialog over the inbox: no new page; Download lists what the file holds, and Delete replaces the dialog's content.
     - Mobbin: [Claude — export data](https://mobbin.com/screens/bbabc6b5-8534-45d8-bdca-a19c9aa6863c) — the export dialog listing what the file will include
     - Mobbin: [Sana — account settings](https://mobbin.com/screens/ccf9c61e-23ab-4baf-87f2-d71d148e8dc4) — settings in a dialog over the app, export and delete as separate blocks
     - Mobbin: [StackAI — delete my account](https://mobbin.com/screens/70497520-f973-4cc8-904d-2e84d47b36f8) — typing a phrase before the red button works
  3. [`designs/13-account-data/option-3.tsx`](../../designs/13-account-data/option-3.tsx) — Deleting gets its own page: Account is two cards; Delete leads to a calm page with what to expect, a nudge to download first, and a box to tick.
     - Mobbin: [The New York Times — delete your account](https://mobbin.com/screens/52105797-62bf-4d3b-8a65-a2266dabae4a) — a full page, What to expect, and a checkbox instead of a word to type
     - Mobbin: [Cloudflare — delete user](https://mobbin.com/screens/b84e5130-6386-4d7a-98c9-7bd738bc6456) — action required at the top, saying what must be resolved first
     - Mobbin: [Hume AI — manage account](https://mobbin.com/screens/61210660-ab2a-4e4f-950f-654580852d72) — settings as cards, Delete account in the last
     - Mobbin: [Dribbble — data export](https://mobbin.com/screens/ae21fb54-cd71-48f1-993e-729f93287cb4) — a sentence on what the download holds, right above its button
- **Pick:** Option 1.
- **Reason:** Owner's choice on 2026-11-01. It was the recommendation: the shortest of the three, and the only one needing no new way of working, since Account is a plain page in the shell.
- **What this settles:**
  - **Account in the user menu** opens a page in the sidebar shell: who you are, then Download your data and Delete your account as two rows, each ending in its action.
  - **Download** is a JSON file straight away, with nothing sent by email.
  - **Delete** asks in a dialog that says what goes and what stays without your name, with DELETE to type.
  - **The only owner of a publisher can't delete**: the dialog says so and sends them to the admins. Other people's records stay, without the name; those are consent records, reports (without the note) and published promotions.

### 14 — Privacy policy

- **Date:** 2026-11-01
- **Issue:** #193. All three options show the same draft text (`designs/14-privacy-policy/parts/`). A control at the bottom right switches to the sign-up card.
- **Options:**
  1. [`designs/14-privacy-policy/option-1.tsx`](../../designs/14-privacy-policy/option-1.tsx) — One plain document: one column, a list of sections at the top, everything open; a line above Continue at sign-up.
     - Mobbin: [Product Hunt — privacy policy](https://mobbin.com/screens/c319e421-72e6-4a45-aedd-c78bf386d44a) — the title and date, then a list of what it covers
     - Mobbin: [Perplexity — privacy policy](https://mobbin.com/screens/b6a26aec-5adf-420b-8147-0680c9a31e47) — one narrow column of plain headings and short paragraphs
     - Mobbin: [Dropbox Dash — sign up](https://mobbin.com/screens/1395a5fa-546e-4eae-acec-152c9866722e) — a line above the button linking the policy, with no checkbox
  2. [`designs/14-privacy-policy/option-2.tsx`](../../designs/14-privacy-policy/option-2.tsx) — Contents beside the text: the list stays beside the text on wide screens, everything open; a line below Continue at sign-up, and a footer link.
     - Mobbin: [Devin — document](https://mobbin.com/screens/c3936cdb-13b2-4b54-b2a2-c7ccf723dd1b) — sections down the left of a long document, the current one marked
     - Mobbin: [The New York Times — account](https://mobbin.com/screens/15672867-8ff4-42bb-a3f4-1fdeacf78708) — a short plain list on the left, the heading and text on the right
     - Mobbin: [Workable — sign up](https://mobbin.com/screens/d9f5a690-d4fe-48c8-b7fb-7e9ef42660d8) — a line under the form, and Privacy policy in a footer
  3. [`designs/14-privacy-policy/option-3.tsx`](../../designs/14-privacy-policy/option-3.tsx) — The short version first: four summary cards, then sections that open one at a time; a checkbox at sign-up.
     - Mobbin: [Uniswap — legal and privacy](https://mobbin.com/screens/9fa03c8b-bcbb-4106-8927-bea5e0440c31) — short cards saying what happens with your data
     - Mobbin: [GetYourGuide — help](https://mobbin.com/screens/1261aff1-3d66-43d9-b3b0-46c22631b788) — plain rows that each open in place
     - Mobbin: [Basecamp — sign up](https://mobbin.com/screens/eb9b2478-3cda-4f70-8684-32cdaadb9ef1) — a checkbox on the form, linking the policy
- **Pick:** Option 2.
- **Reason:** Owner's choice on 2026-11-01. It was the recommendation: with 12 sections the contents list helps, all the text stays visible, and sign-up needs no extra step.
- **What this settles:**
  - **`/privacy`** is open to everyone, with the contents beside the text, above it on a phone.
  - **Sign-up** has a line below Clerk's card rather than inside it, since the card is Clerk's. No checkbox.
  - **Links:** a Privacy link below the card on the sign-in, sign-up and onboarding pages, and a line on Account.
  - **Added in the build:** a link back to Unicorn Email, and a Draft notice until the policy is in force.

### 15 — Moderation queue

- **Date:** 2026-11-14
- **Issue:** #64. All three options use the same mock queue and decisions (`designs/15-moderation/parts/`): sends held from publishers who aren't verified, reported promotions, and promotions the prepublish checks flagged.
- **Options:**
  1. [`designs/15-moderation/option-1.tsx`](../../designs/15-moderation/option-1.tsx) — Tabs over one table: tabs with counts, one row per item ending in Approve and Reject; a row opens the promotion in a side sheet.
     - Mobbin: [Circle — moderation](https://mobbin.com/screens/6c0687e1-5bf7-47b8-8e01-1d7a57f99b89) — a Moderation page with tabs and counts, and a plain table of flagged content
     - Mobbin: [Google Workspace — moderation](https://mobbin.com/screens/a3f540cf-f18d-457f-86c4-05c256f43c27) — one line saying held messages reach no one until acted on
     - Mobbin: [Deel — action required](https://mobbin.com/screens/b6d82ee0-8694-4f55-a1d5-9f0964c8b13c) — rows ending in an approve and a deny control
  2. [`designs/15-moderation/option-2.tsx`](../../designs/15-moderation/option-2.tsx) — A feed of cards: one column filtered by chips; each card says why it's here, can show the promotion in place, and ends in its decisions.
     - Mobbin: [Reddit — mod queue](https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4) — cards with the flag beside the title and Approve and Remove beneath
     - Mobbin: [X — moderation log](https://mobbin.com/screens/fc37ca5f-ac9f-4bf8-9065-76437e630847) — the post itself in the card, with the rule it broke under it
     - Mobbin: [7shifts — pending requests](https://mobbin.com/screens/cc7d3fa8-66ee-45cb-9332-e7e557975c70) — each line ending in Approve and Decline
  3. [`designs/15-moderation/option-3.tsx`](../../designs/15-moderation/option-3.tsx) — One at a time: the promotion fills the page with a panel beside it saying why it's here; deciding moves on to the next, with Undo.
     - Mobbin: [Wix — review and approve](https://mobbin.com/screens/2304336e-a523-460e-9f8a-2d5ed586144b) — review the content itself, with when it would go out, then Approve or Dismiss beside it
     - Mobbin: [Whop — review answers](https://mobbin.com/screens/88f31e08-8b43-4cf7-b26f-6d73d6a73dc1) — one request at a time with two equal, plainly worded decisions
     - Mobbin: [Buffer — review content](https://mobbin.com/screens/e1a5b7cb-1f3b-4c3b-8930-feee1c348ec5) — says up front how many items need a look
- **Pick:** Option 3.
- **Reason:** Owner's choice on 2026-11-14.
- **What this settles:**
  - **The queue is worked one item at a time.** "1 of 5 to look at" with previous and next; the promotion fills the page through `PromotionFrame`, as subscribers will see it; on phones the panel sits above it.
  - **The panel** shows why the item is here, its publisher, and for a held send who it goes to and when, then its two decisions: Approve send or Reject; Keep it or Take down; Looks fine or Take down. A held send from a publisher who isn't verified also offers Verify.
  - **Deciding moves on to the next item**, and the header offers Undo for the last decision.
  - **Reject and Take down need a reason**, as Suspend does (design 09). The publisher sees the reason, never the note; both are in the audit log.
  - **When nothing is left**, the page says so and what will show up there.
- **Built in #64 (2026-11-14):**
  - **The queue is its own page, Moderation (`/moderation`),** in the admin's sidebar after Admin. It replaces the Reports sheet: reported promotions are in the queue now.
  - **What's in it:** sends held because their publisher isn't verified; live promotions reported since an admin last kept them; live promotions published with prepublish warnings since then. A promotion both reported and flagged shows once, as reported, with its warnings among the reasons. Oldest first.
  - **The reasons are the admins' existing list** (`convex/lib/adminReasons.ts`), as for Suspend and Take down, not the mock's.
  - **Undo** shows after a decision, with what was done. It reopens a kept promotion, puts a rejected send or an approval that hasn't started going out back in review, and restores a takedown. An approval that has started going out can't be undone, and says so.
  - **A live promotion loads from the content origin** in the queue, as subscribers see it; a held send renders in place, as it isn't the promotion's current revision yet.
  - **Verify** sits under a held send's decisions. It lets the publisher's later sends go out without review; the send in front of you still needs its decision.
  - **The studio** shows a held send as In review, with Withdraw, and a rejected one as Not approved with the admin's reason and Publish again (#229).

### 16 — Publisher verification

- **Date:** 2026-11-14
- **Issue:** #65. All three options share a mock publisher, record and verification steps (`designs/16-publisher-verification/parts/`). A publisher proves they own their website with a DNS TXT record or a meta tag; once it's found, an admin approves it in the moderation queue; readers see a verified mark. A panel at the bottom right switches between the publisher's, the admin's and the reader's view, and sets the step.
- **Options:**
  1. [`designs/16-publisher-verification/option-1.tsx`](../../designs/16-publisher-verification/option-1.tsx) — One settings page: a Verification page in the studio's settings with the website, its status, the record with Copy, and Check now. Readers get a mark with a tooltip.
     - Mobbin: [Grok — domain](https://mobbin.com/screens/68e05949-06ff-43d9-aa74-51ede25936d4) — one domain on its own page, a Pending badge beside it, and the TXT value with Copy
     - Mobbin: [Resend — domain](https://mobbin.com/screens/ee71c976-8c06-4610-b736-afbb27829f87) — a status under the domain's name and one button to check the records again
     - Mobbin: [Upwork — your status](https://mobbin.com/screens/ebb17436-355e-49f0-91c9-cc4a6c4d96ee) — the status said plainly, with what verifying gets you above the button
  2. [`designs/16-publisher-verification/option-2.tsx`](../../designs/16-publisher-verification/option-2.tsx) — Three steps: numbered steps that each say whether they're done (your website, prove it's yours, Unicorn Email reviews it). Readers see the mark and the word Verified.
     - Mobbin: [Outseta — setup steps](https://mobbin.com/screens/18bd2af6-3823-4b98-aa54-80ba10af9e15) — numbered steps, each with its status on the right, and Verify at the end of the last
     - Mobbin: [folk — verified step](https://mobbin.com/screens/53d5ca64-47e3-4745-b549-cd0be5477aca) — a step that turns to Verified, with a line on what you can do now
     - Mobbin: [Tripadvisor — prove it](https://mobbin.com/screens/fa704337-299a-444d-add7-d158fd9a4b61) — two ways to prove it, side by side, with what each needs
  3. [`designs/16-publisher-verification/option-3.tsx`](../../designs/16-publisher-verification/option-3.tsx) — Asked where you work: a Get verified card on the studio's dashboard opens a dialog with the record and an "I've added it" box. Readers can select the mark for a short About card.
     - Mobbin: [Base — get verified](https://mobbin.com/screens/4a6c1935-667c-452b-8a9e-bc704dbd72f3) — "Get verified" introduced by what it gets you, before any steps
     - Mobbin: [Google Workspace — verify domain](https://mobbin.com/screens/f238c4b7-1fe5-47a3-9b33-7ec625531ada) — the code to paste, then a box to tick once it's added, before Confirm
     - Mobbin: [Instagram — about this account](https://mobbin.com/screens/7a5b6194-7755-4c77-9739-02fc22103273) — the badge beside a name opening a card saying what verified means
- **Pick:** Option 2.
- **Reason:** Owner's choice on 2026-11-14.
- **What this settles:**
  - **Verification is three numbered steps,** each saying whether it's done: Your website, Prove it's yours, Unicorn Email reviews it.
  - **Proving it** offers a DNS TXT record or a meta tag on the homepage, each value with Copy, then Check now. A first miss says the record isn't found yet, as DNS takes a while.
  - **Once the record is found, an admin decides** in the moderation queue; Not approved gives the reason.
  - **What verifying gets you** is said before the steps: sends go out without review, and readers see the mark.
  - **Readers see the mark and the word Verified** beside the publisher's name.
- **Built in #65 (2026-11-15):**
  - **Get verified is its own studio page, Verification (`/studio/verification`),** after Assets. Only an owner can ask and check; designers see where it stands.
  - **A publisher that applied without a website** gives one in step 1. Addresses that can't be verified (localhost, IP addresses, ports) are refused.
  - **Check** looks up the TXT record over DNS-over-HTTPS, then reads the start of the home page for the meta tag. It's limited to 30 checks an hour per publisher.
  - **Once found, the request is a Verification request in the moderation queue** (design 15), with the website, how it was found and the publisher's history, and a reminder to check it isn't a lookalike. Verify, or Decline with one of the admins' reasons; the publisher sees the reason, never the note, and can ask again.
  - **The mark** shows beside the name in the inbox list, the reading pane, the full-screen reader, the Brands directory and brand pages. In the readers and on brand pages it has the word Verified.

### 17 — Admin users and audit log

- **Date:** 2026-11-14
- **Issue:** #65. Finding a user and reading what they belong to and do (read only), and the audit log with filters and a CSV export. All three options share mock users and log entries (`designs/17-admin-users/parts/`).
- **Options:**
  1. [`designs/17-admin-users/option-1.tsx`](../../designs/17-admin-users/option-1.tsx) — Two tables: Users and Audit log as two plain tables. Users is searched and opens a side sheet; the log has a menu per filter and Export CSV.
     - Mobbin: [Supabase — users](https://mobbin.com/screens/0cb2b22a-4a91-4251-a2eb-ca8b23c82071) — a users table searched by email, with the chosen user in a panel on the right
     - Mobbin: [Vanta — event log](https://mobbin.com/screens/41659ab7-5710-4abf-91ca-c6bf482c9b0b) — one dropdown per filter, a date range and Export CSV beside them
     - Mobbin: [Productboard — members](https://mobbin.com/screens/eee7005c-5aaf-4816-b7c8-1f5f6e5d64de) — a quiet table of name and email rows, opening into a side sheet
  2. [`designs/17-admin-users/option-2.tsx`](../../designs/17-admin-users/option-2.tsx) — Beside each other: the Publishers layout (design 09), users down the left and the chosen one beside them with their history. The audit log stays in a sheet, with toggles and Export.
     - Mobbin: [Canny — people](https://mobbin.com/screens/b0cc42bd-8c76-470d-ab23-7cdf0d36f195) — a searchable list of people beside the chosen one's details
     - Mobbin: [Zoho CRM — users](https://mobbin.com/screens/072d6a70-598d-4195-97ed-c6c8b84d4be6) — users on the left, the chosen user's details on the right, an Admin badge by the name
     - Mobbin: [Front — audit log](https://mobbin.com/screens/0c2efddc-d2d9-4a17-b589-34523d08e1d8) — filters in a row above the log and Export beside them
  3. [`designs/17-admin-users/option-3.tsx`](../../designs/17-admin-users/option-3.tsx) — Search first: one Activity page, find a user at the top, the log below as sentences, filtered by chips added with Add filter, and Download.
     - Mobbin: [PlanetScale — add filter](https://mobbin.com/screens/d7448333-6400-49dd-b11f-e48e4e229200) — Add filter opening a small menu of what to filter by, one at a time
     - Mobbin: [Klaviyo — search and chips](https://mobbin.com/screens/1f44450b-8a6f-4d19-83e8-24addf2ca0e8) — a search box first, then filter chips, each clearable in place
     - Mobbin: [Customer.io — activity](https://mobbin.com/screens/decad923-b3e9-4e22-8166-7b20e6c22140) — each event as one sentence naming who did what, with the time at the end
- **Pick:** Option 2, with a small gap between the users in the list.
- **Reason:** Owner's choice on 2026-11-14.
- **What this settles:**
  - **Users is laid out like Publishers** (design 09): a list searched by name or email down the left, each row an avatar, name and email with a small gap between rows; the chosen user beside it.
  - **A user's page** shows when they joined and were last seen, follows and reports made as counts, the publishers they belong to, and their history in the audit log. An Admin badge sits by an admin's name.
  - **It's read only.** Which brands someone follows and what they reported stay private; only the counts show, and the page says so.
  - **The audit log** opens in a sheet from Audit log at the top right, with filters and Export.

### 18 — Notices and appeals

- **Date:** 2026-11-15
- **Issue:** #66. All three options share a mock takedown and suspension, the appeal form and where an appeal stands (`designs/18-appeals/parts/`). A publisher sees the decision with its reason (never the admin's note) and can appeal it once, with a message. An admin who didn't make the decision upholds it with a reply the publisher sees, or reverses it, from the moderation queue (design 15), with the promotion beside the appeal for a takedown. Controls at the bottom right switch the notice, where the appeal stands, and whose view.
- **Options:**
  1. [`designs/18-appeals/option-1.tsx`](../../designs/18-appeals/option-1.tsx) — On the thing itself: a banner over the studio, and the taken-down promotion's row, open one dialog with the reason, what it means and Appeal; the appeal's progress shows in the same dialog.
     - Mobbin: [TikTok — restricted video](https://mobbin.com/screens/50fc627d-79ca-4b2b-810a-9b5cc9423a91) — a banner over the studio opening a dialog with the item, the reason, and Appeal
     - Mobbin: [TikTok — appeal received](https://mobbin.com/screens/52ceb8ef-8046-4211-8e94-a33cd1aed69b) — the same dialog turning into "Appeal received", the reason kept beside it
     - Mobbin: [Stripe — account status](https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8) — what happened and what to do now, said plainly, with the review's progress
  2. [`designs/18-appeals/option-2.tsx`](../../designs/18-appeals/option-2.tsx) — Your standing: a Standing page in the studio, with whether you can publish, every action admins have taken, and appeals in their own tab; a row opens in place with the reason and the appeal.
     - Mobbin: [Upwork — account health](https://mobbin.com/screens/4a11dba0-b37b-4a99-91bf-a00f5d7bb103) — platform access and standing side by side, above an enforcement history with violations and appeals as two tabs
     - Mobbin: [Threads — account status](https://mobbin.com/screens/ed92efa2-20ab-4826-92ec-098e576584e0) — "Actions we've taken" as plain rows in the account's own settings
     - Mobbin: [Stripe — account status](https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8) — what happened and what to do now, with the review's steps beside it
  3. [`designs/18-appeals/option-3.tsx`](../../designs/18-appeals/option-3.tsx) — Notices: a bell in the studio's header collects notices from Unicorn Email; each opens as a page with the reason, a timeline of what happened since, and the appeal.
     - Mobbin: [Contra — notifications](https://mobbin.com/screens/ea5ec766-95eb-44d1-82f6-540764e47b74) — decisions about your work arriving as notifications, unread marked
     - Mobbin: [Hashnode — notifications](https://mobbin.com/screens/751b5d77-fd9b-4e62-8145-9c14932a17eb) — one plain list of notices, a sentence each and when
     - Mobbin: [Hashnode — report form](https://mobbin.com/screens/29c5d0e4-816c-44ae-b0fd-790482eb2bf2) — a calm form page: a message box, Submit, and how long a reply takes
- **Pick:** Option 2.
- **Reason:** Owner's choice on 2026-11-15.
- **What this settles:**
  - **Standing is its own studio page** (`/studio/standing`), in the studio's links. It says whether the publisher can publish now, and why not when suspended.
  - **Actions taken** lists every decision admins made about the publisher: takedowns and suspensions, each with its reason (never the admin's note), when, and what it means. A row opens in place.
  - **Appeals** is its own tab. Each decision can be appealed once, with a message of up to 1,000 characters; the row then shows where it stands: waiting, upheld with the admin's reply, or reversed.
  - **The admin decides in the moderation queue,** where an appeal is a fifth kind of item, with the decision, its private note, the appeal and, for a takedown, the promotion. An admin other than the one who decided upholds it with a reply, or reverses it (restore, or reinstate). Both are in the audit log.

### 19 — Analytics

- **Date:** 2026-11-16
- **Issue:** #67. All three options share mock totals for four sent promotions and nine weeks of followers (`designs/19-analytics/parts/`). Every number is a total: no option lists or links to a single follower, and any count or rate from fewer than 10 people shows as "Fewer than 10" or a dash. The fourth promotion went to 8 people, to show that. Opened counts followers who opened it at least once; opened full screen, those who expanded it; unfollowed, those who left within a week of it arriving.
- **Options:**
  1. [`designs/19-analytics/option-1.tsx`](../../designs/19-analytics/option-1.tsx) — Numbers in the list: the Promotions list carries each sent promotion's numbers in columns, with 30-day totals above; a row opens a side sheet with the funnel.
     - Mobbin: [Loops — campaigns](https://mobbin.com/screens/116994c2-d023-4a15-8b04-c091822348bf) — sends and open rate as quiet columns in the campaign list itself
     - Mobbin: [Customer.io — analysis](https://mobbin.com/screens/c58a8a79-3c1b-4e54-8ffc-8e02ebdcc519) — a rate with its count under it, and a totals row above the campaigns
     - Mobbin: [Kajabi — email campaigns](https://mobbin.com/screens/1bd7d306-6cb4-4e55-807c-691dfa810209) — a dash where there's nothing to show, rather than a misleading 0%
  2. [`designs/19-analytics/option-2.tsx`](../../designs/19-analytics/option-2.tsx) — A report per promotion: four numbers across the top beside the usual, the funnel with its drop-off, and the unfollows after.
     - Mobbin: [Outseta — broadcast performance](https://mobbin.com/screens/7a71aa0b-3ec9-4a09-ad81-bca70ab64b18) — one report per send, with delivered and opened as numbers over thin bars
     - Mobbin: [Mailchimp — conversion funnel](https://mobbin.com/screens/ddfbd5d9-4aec-4614-afdc-94c82bde4fae) — the funnel's steps in a row, with the drop-off between each
     - Mobbin: [Juicebox — sequence analytics](https://mobbin.com/screens/774a41e7-26b8-43b9-9d05-41db01134411) — stat cards across the top, each with how it compares
  3. [`designs/19-analytics/option-3.tsx`](../../designs/19-analytics/option-3.tsx) — Audience over time: an Insights page leads with followers and how many came and went each week, then the usual rates and recent promotions.
     - Mobbin: [Klaviyo — subscriber growth](https://mobbin.com/screens/3164af62-f2f2-4f32-a3f3-6d59331ce6ba) — followers as a line beside new and lost as bars, each with its total above
     - Mobbin: [Kit — subscribers](https://mobbin.com/screens/35b96220-1685-4827-a7d1-64bc1419bba1) — lifetime totals and recent averages in one strip under the chart
     - Mobbin: [Substack — home](https://mobbin.com/screens/4bf687f1-37ea-4584-98fb-8fca277b37a1) — a home that opens on the audience, with the latest post beside it
- **Pick:** Option 2.
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **Each sent promotion has a report,** opened from its row in Promotions, with a picker to move between sent promotions.
  - **Four numbers across the top:** delivered, opened, opened full screen and favorited, each beside the publisher's usual over their last three sends.
  - **The funnel** from delivered to favorited, with how many dropped off at each step; then **after it arrived**, how many unfollowed within a week.
  - **Totals only.** No view lists a follower; a count or rate from fewer than 10 people is hidden, and a send to fewer than 10 shows no numbers. Rates under 1% show to one place.
  - **Opened and opened full screen are recorded from now on,** as the first time each follower opened it and expanded it; earlier sends show those two as not recorded.

### 20 — Follow links and button

- **Date:** 2026-11-16
- **Issue:** #68. All three options share a mock follow link (`unicornemail.com/f/<slug>`), the follow button's code, a QR code and the follow step (`designs/20-follow-links/parts/`). The button is a plain link styled inline: no script of ours runs on a publisher's site. A new visitor goes from the link to following in one flow: sign up, come back, confirm. Controls at the bottom right switch between the publisher's view and the visitor's, new or already a reader.
- **Options:**
  1. [`designs/20-follow-links/option-1.tsx`](../../designs/20-follow-links/option-1.tsx) — Share dialog: Share in the studio header opens a dialog with the link, Copy and a QR code, and a tab with the button's code. The link opens the brand's public page.
     - Mobbin: [Delphi — share](https://mobbin.com/screens/4bae6e7f-5782-4fb7-89fe-b6c85f99c44b) — a QR code above the link and Copy, in one small dialog
     - Mobbin: [Wise — pay link](https://mobbin.com/screens/d4a38eea-c5a2-41ae-82f6-41502265ec29) — Copy link and Download side by side under the code
     - Mobbin: [Substack — share profile](https://mobbin.com/screens/96f77f32-b1c0-4d4e-882d-592eb08a9d29) — the shared page previewed as a card at the top of the dialog
  2. [`designs/20-follow-links/option-2.tsx`](../../designs/20-follow-links/option-2.tsx) — A follow page: the link opens a page whose only job is following; a Get followers card on the dashboard holds the link and the code.
     - Mobbin: [beehiiv — subscribe page](https://mobbin.com/screens/5ae7e5d6-1a93-4ce9-a056-6b490fdc4cd9) — a subscribe page with nothing but the name and one action
     - Mobbin: [Hashnode — newsletter](https://mobbin.com/screens/c3c82dc3-8d17-48d3-a891-075c556f9c4a) — a line on what you'll get, then recent posts below the action
     - Mobbin: [The New York Times — newsletter sign-up](https://mobbin.com/screens/b7b695c1-8bc7-46a5-a96b-6fe0f383266d) — how often it arrives, beside the sign-up button
  3. [`designs/20-follow-links/option-3.tsx`](../../designs/20-follow-links/option-3.tsx) — Button builder: a Grow page to choose the button's look and words, see it on a sample of your website, and copy its code; the link sits above. Both open the follow page.
     - Mobbin: [Chatbase — chat widget](https://mobbin.com/screens/d552c617-816a-42c2-a930-050e35338e7a) — settings on the left, the widget live on the right, the code with Copy below
     - Mobbin: [ElevenLabs — widget](https://mobbin.com/screens/3233daf0-a4c9-435e-b09a-81489a89cc94) — a few named variants as a segmented choice, rather than free styling
     - Mobbin: [Zendesk — web widget](https://mobbin.com/screens/038781ef-06f0-4264-bf53-d8da31d56379) — the preview framed as the customer's own page
- **Pick:** Option 2.
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **Each approved publisher has a follow link,** `/f/<slug>`, which opens a page whose only job is following: avatar, name, what they publish and how often, one button, and their recent public emails.
  - **A new visitor** sees Sign up to follow, makes an account, and comes back to the page to confirm; **a reader** confirms at once. Following still asks for consent, as everywhere else. Someone who already follows sees that they do.
  - **A Get followers card on the studio's dashboard** holds the link with Copy, a way to see the page, and the follow button's code.
  - **The button is a plain link styled inline,** with no script on the publisher's site.

### 21 — Publisher teams and roles

- **Date:** 2026-11-16
- **Issue:** #69. All three options share the roles and what each may do, Alder & Oak's mock team and a waiting invite, the invite email, and the invitee's page (`designs/21-publisher-teams/parts/`). Invites are emailed from `invites@unicornemail.com` with React Email through Resend, with no open or click tracking; the link can also be copied to send another way. Controls at the bottom right switch between the owner's view, a designer's, the invite email and the invitee's page.
- **Options:**
  1. [`designs/21-publisher-teams/option-1.tsx`](../../designs/21-publisher-teams/option-1.tsx) — One team page: invite on one line at the top, the team with each role as a menu that says what it allows, and waiting invites below with Resend email and Copy link. The publisher switcher sits at the top of the sidebar.
     - Mobbin: [Lyssna — team members](https://mobbin.com/screens/249efdbd-e4f4-4fc7-a442-97f80c2c9a68) — invite as one row above the team, and a role menu where each role says what it can do
     - Mobbin: [Loops — team](https://mobbin.com/screens/653b13b2-4f92-41e9-aaae-68bced1e4eee) — a plain list of the team with "(you)" by your own name, and pending invites in it
     - Mobbin: [Hotjar — site switcher](https://mobbin.com/screens/7157c63f-ee8e-46ba-851a-4bd2f21a8dd5) — the switcher at the top left, listing every place you belong to
  2. [`designs/21-publisher-teams/option-2.tsx`](../../designs/21-publisher-teams/option-2.tsx) — Invite in a side panel: a table of members with a tab for waiting invites; Invite member opens a side panel where each role is a described choice, then confirms the email went. Switching is in the account menu.
     - Mobbin: [Hashnode — members and roles](https://mobbin.com/screens/fc3b71d9-60d3-4dea-9302-ec5d7b8505e1) — Team members and Pending invites as tabs, with Invite member at the top right
     - Mobbin: [beehiiv — invite team member](https://mobbin.com/screens/08d14944-4ca3-4dee-a021-18722d5d2abe) — inviting in a side panel, each role a choice with a sentence on what it allows
     - Mobbin: [Uxcel — account menu](https://mobbin.com/screens/3a8bb4e5-cb7b-4148-a0ca-0b92c38d5a6e) — workspaces listed in the account menu with a check by the current one
  3. [`designs/21-publisher-teams/option-3.tsx`](../../designs/21-publisher-teams/option-3.tsx) — Your publishers: the studio opens on cards of every publisher you belong to; Team on a card opens a dialog with an invite link per role, emailing one person an invite, and the team.
     - Mobbin: [Webflow — workspace](https://mobbin.com/screens/e6ef30e7-d8d2-450f-b039-1fd1ccc0bdd3) — the places you belong to as cards on a page of their own
     - Mobbin: [Cohere — invite team members](https://mobbin.com/screens/375b879f-604c-4ecf-ab68-1e0da1310259) — an invite link with its role beside it, above inviting one address with a role
     - Mobbin: [Dub — invite teammates](https://mobbin.com/screens/b810f603-540c-4891-a0f2-9358d8714a58) — saying in the dialog how long invites last
- **Pick:** Option 1, with option 2's tabs. Built as: [`designs/21-publisher-teams/chosen.tsx`](../../designs/21-publisher-teams/chosen.tsx)
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **Three roles:** owner (one per publisher; everything, and hands the publisher on), admin (invites and removes people, verification, appeals, and designs), designer (makes, edits and publishes promotions, and sees their reports). Nobody is invited as owner.
  - **A Team page in the studio** for everyone on the team. The owner and admins invite by address and role on one line, change roles from a menu that says what each allows, and remove people; designers see the team without those controls.
  - **Below the invite line, two tabs:** Members · N, a table of the team with when each joined and their role, and Invited · N (owner and admins only), the invites still waiting.
  - **Invites are emailed** from `invites@unicornemail.com` (React Email, Resend, no tracking) and last 14 days. Each waiting invite has Resend email, Copy link and Withdraw.
  - **The invitee** opens the link, signs up first if they're new, and joins with Join the team, or declines.
  - **A publisher switcher** replaces the logo at the top of the studio's sidebar, listing every publisher you belong to with your role there.
  - **Role changes, invites, joins and removals are audited and checked on the server.**

### 22 — Template gallery and snippets

- **Date:** 2026-11-16
- **Issue:** #70. All three options share the mock starters, Alder & Oak's templates, past promotions and snippets, a scaled preview, and the editor frame (`designs/22-template-gallery/parts/`). Starters are Unicorn Email's and checked like any promotion; starting from one, a template or a past promotion makes a copy. Inserting a snippet copies its HTML (and CSS) in, so later changes to it never reach promotions already sent. Controls at the bottom right switch between where you start and the editor.
- **Options:**
  1. [`designs/22-template-gallery/option-1.tsx`](../../designs/22-template-gallery/option-1.tsx) — One place to start: New promotion opens a full-page picker with starters by goal, your templates and past promotions as tabs, then a name and Start. In the editor, a Snippets dialog to insert one or make a new one.
     - Mobbin: [Mailchimp — select a template](https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52) — choosing a template in a full-page view over the app, with a close in the corner
     - Mobbin: [Squarespace — templates store](https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279) — goals as tabs across the top, "Previously used" among them, and Start blank
     - Mobbin: [Kit — add a snippet](https://mobbin.com/screens/547b43d7-4183-401a-bb28-f9fb1ce7b47f) — "Add a snippet" as a small dialog over the editor, with search and Create
  2. [`designs/22-template-gallery/option-2.tsx`](../../designs/22-template-gallery/option-2.tsx) — Templates page with sections: starters above your templates and a Snippets tab; Duplicate and Save as template on each promotion; a snippets panel beside the code.
     - Mobbin: [Wix — email templates](https://mobbin.com/screens/29f7f87b-1b77-4d1e-aff4-58b048535a76) — "Designed templates" as a section of tall previews named by what they're for
     - Mobbin: [Airtable — duplicate](https://mobbin.com/screens/a2f280ad-4f7f-4b90-aca0-669408121693) — a duplicate dialog with the new name and switches for what comes along
     - Mobbin: [Pipedrive — content editor rows](https://mobbin.com/screens/638a2296-7814-4e7f-bb54-9068e8b1a22d) — saved rows as a searchable column of previews beside the email
  3. [`designs/22-template-gallery/option-3.tsx`](../../designs/22-template-gallery/option-3.tsx) — A library with a large preview: starters by goal, your templates, past promotions and snippets down the left, cards in the middle, the chosen one large on the right. In the editor, a Snippets sheet with Save selection.
     - Mobbin: [Flodesk — templates by goal](https://mobbin.com/screens/ae778614-ca13-466e-a21e-514fb7de721a) — "What's your goal?" as a plain list down the left of the templates
     - Mobbin: [Salesforce — email layout](https://mobbin.com/screens/54491d87-66f5-49cb-a229-47e179f62c29) — the layouts as small cards with a large preview of the chosen one beside them
     - Mobbin: [Flodesk — favorite blocks](https://mobbin.com/screens/ce6cd555-f787-4cac-98ff-29ced8bc4eeb) — saved blocks as a column of previews beside the email, to drop back in
- **Pick:** Option 1, with option 3's snippets sheet. Built as: [`designs/22-template-gallery/chosen.tsx`](../../designs/22-template-gallery/chosen.tsx)
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **New promotion opens one full-page picker** with three tabs: Starters (Unicorn Email's, filtered by goal: Launch, Sale, Story, Newsletter, Seasonal), Your templates, and Past promotions. Start blank stays in the corner. Picking one shows a bar at the foot with the promotion's name and Start promotion.
  - **Starters are Unicorn Email's,** shared by every publisher, and pass the sanitizer and the prepublish checks. Starting from one makes the publisher's own copy.
  - **A past promotion starts a copy:** a new draft with its design; its history, reports and who received it stay with the original.
  - **Snippets are the publisher's** pieces of HTML. In the editor, a Snippets sheet on the right lists them, previewed with the promotion's own CSS, and Insert copies one in at the cursor. HTML selected in the code when the sheet opens can be saved as a new snippet, with a name. Built without a separate Save selection button in the bar: the sheet offers it whenever something is selected.

### 23 — Notifications

- **Date:** 2026-11-16
- **Issue:** #71. All three options share the mock state (everything off until turned on), the digest and browser settings rows, a per-publisher menu (Digest and browser, Digest only, Browser only, Off), the digest email and the browser notification (`designs/23-notifications/parts/`). Both are notices only: a promotion's name and who sent it, linking to it in the inbox. Turning notifications off never unfollows. Controls at the bottom right switch between the settings, the digest email and the browser notification.
- **Options:**
  1. [`designs/23-notifications/option-1.tsx`](../../designs/23-notifications/option-1.tsx) — One Notifications page: the digest and browser notifications as two switches, then every publisher you follow with a menu of which it uses.
     - Mobbin: [Later — devices and notifications](https://mobbin.com/screens/8b195bbf-955e-4fdc-84a3-a6f9def55c95) — Email and Push as two plain sections of switches on one settings page
     - Mobbin: [Digg — notification settings](https://mobbin.com/screens/9d65130e-3cdc-4e42-92f0-892ed535606a) — general switches first, then each community with its own None / In app / Push menu
     - Mobbin: [Vanta — email digests](https://mobbin.com/screens/a72333eb-ec02-4b30-9e23-bfc794ddfbce) — a digest switch that, once on, offers how often to send it
  2. [`designs/23-notifications/option-2.tsx`](../../designs/23-notifications/option-2.tsx) — A bell on each subscription: each row in Subscriptions gains a bell menu; choosing a channel that's off turns it on, with a short note before the browser asks. Notification settings above the list.
     - Mobbin: [Campsite — channel notifications](https://mobbin.com/screens/630d697e-38e2-4c5c-9608-68eb1ffb5c98) — a bell beside Joined on each channel row, opening its notification choices
     - Mobbin: [Slack — channel notifications menu](https://mobbin.com/screens/2b4ce17d-4c08-4230-aea5-9266b7bc5493) — each choice in the menu with a line saying what it means
     - Mobbin: [hilos — turn on notifications](https://mobbin.com/screens/8e09c2a5-98e3-444f-bcf2-f88ba533ca1f) — saying what notifications are for, and that the browser asks next, before it asks
  3. [`designs/23-notifications/option-3.tsx`](../../designs/23-notifications/option-3.tsx) — Asked when you follow: two unticked boxes and Not now straight after following; Account gains a Notifications section with a box per channel per publisher.
     - Mobbin: [Eventbrite — get alerts](https://mobbin.com/screens/7ce4d5f5-4524-4050-914f-ff763e3340fa) — asking about alerts straight after following, over the page you followed from
     - Mobbin: [AirOps — notification preferences](https://mobbin.com/screens/a33cf381-5620-42a5-8533-afa05089d716) — a table with one row per thing and one column of switches per channel
     - Mobbin: [Intercom — notification preferences](https://mobbin.com/screens/2f3ff7ad-6480-4b4f-8736-5a7b7547b4ec) — each channel named and explained once at the head of its column
- **Pick:** Option 2. Built as: [`designs/23-notifications/option-2.tsx`](../../designs/23-notifications/option-2.tsx)
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **No new page.** Each row in Subscriptions gets a bell menu beside its follow switch: Digest and browser, Digest only, Browser only, or Off, each with a line saying what it means. Rows say which is on.
  - **Everything starts off.** Choosing a publisher's channel turns that channel on. The first time it's the browser, a short dialog says what's coming and that the browser asks next, before it does.
  - **Notification settings** above the list holds the two channels: the email digest (daily or weekly, at 8am in the subscriber's time zone, to their sign-in address, skipped when nothing arrived) and browser notifications for this browser, with what to do when the browser blocks them.
  - **Notices only:** the digest lists each promotion's publisher, name and when, linking into the inbox; a browser notification shows the publisher and name. Promotions themselves are never emailed. The digest comes from `digest@unicornemail.com` (React Email, Resend, no tracking) with links to change it or turn it off.
  - **Notifications are separate from following.** Turning them off never unfollows; unfollowing stops them.

### 24 — Inbox organization and power-user tools

- **Date:** 2026-11-16
- **Issue:** #72. All three options share the mock state (labels, muted publishers, saved searches on top of design 02's inbox), the inbox table with label chips and a Muted mark, the label list, the mute dialog, the command palette and the shortcuts (`designs/24-inbox-organization/parts/`). Every option runs the same keys: J and K move, X selects, E archives, S favorites, U marks read or unread, L labels, M mutes the publisher, / searches, ? lists the shortcuts and ⌘K opens commands. Single keys never fire while typing or with a dialog or menu open. Controls at the bottom right switch between each option's key screens.
- **Options:**
  1. [`designs/24-inbox-organization/option-1.tsx`](../../designs/24-inbox-organization/option-1.tsx) — Labels down the left: a column with the folders, labels with counts and a plus, then saved searches; Label and Mute in the bulk toolbar.
     - Mobbin: [Cloaked — inbox with categories](https://mobbin.com/screens/be1d5c4b-2c3a-4173-b04d-5aa37f46609c) — a second column with the mailboxes, then categories under their own heading with a plus to add one
     - Mobbin: [Proton — label as](https://mobbin.com/screens/c4463e29-f21c-414f-9bc6-ff781741d52d) — Label as from the bulk toolbar, a list with a filter field and a tick per label
     - Mobbin: [Zendesk — keyboard shortcuts](https://mobbin.com/screens/f679b815-490f-4349-a70b-36c23bb89a18) — the shortcuts dialog in two columns, grouped by where they work, keys as chips
  2. [`designs/24-inbox-organization/option-2.tsx`](../../designs/24-inbox-organization/option-2.tsx) — Everything from ⌘K: the inbox as today, with the search field turned into Search or run a command, a key hint line at the foot, and where you are as chips.
     - Mobbin: [Superhuman Mail — command](https://mobbin.com/screens/1f3fb485-0f95-4826-bca2-74fed2449f6f) — one command box over the inbox listing actions such as Label, each with its key on the right
     - Mobbin: [ClickUp — search and commands](https://mobbin.com/screens/137326d0-2a37-48a8-8d27-cf85dee3d85e) — search and commands in one box at the top of the page, with a hint along its foot
     - Mobbin: [Notion Mail — inbox filters](https://mobbin.com/screens/8aec2e56-7abe-4a9f-8117-b4e5392db612) — what the list is showing as removable chips above it
  3. [`designs/24-inbox-organization/option-3.tsx`](../../designs/24-inbox-organization/option-3.tsx) — Views beside the folders: saved searches as tabs after the folders, Label, Publisher and Unread filters with Save as view, and a menu at the end of each row.
     - Mobbin: [Notion Mail — views](https://mobbin.com/screens/56b847ba-3585-4b1e-9c84-3bb70cd9797d) — views kept alongside the inbox, with the filters that make each one as chips above the list
     - Mobbin: [Pipedrive — labels and filters](https://mobbin.com/screens/9f7f7509-c104-4490-9995-46071e539830) — Labels and Filters as two menus above the list, and a small form to name a new one
     - Mobbin: [Frame.io — keyboard shortcuts](https://mobbin.com/screens/7bf0c9af-dd42-4511-a35e-15e097df461b) — a shortcuts list with a search field at the top
- **Pick:** Option 3. Built as: [`designs/24-inbox-organization/option-3.tsx`](../../designs/24-inbox-organization/option-3.tsx)
- **Reason:** Owner's choice on 2026-11-16.
- **What this settles:**
  - **Saved searches are views.** They sit as tabs after Inbox, Unread, Favorites and Archive. A view keeps a search and its filters (label, publisher, unread); Add view and Save as view name it, and it can be removed.
  - **Filters above the list** narrow any folder or view: Label, Publisher and Unread, with Clear. Search stays in the header.
  - **Labels** are the subscriber's own, with a colour each, shown as chips on rows. Labelling is a filterable list with a tick per label and Create for a new name, from the bulk toolbar, a row's menu, L or the palette. Labelling never moves a promotion out of its folder.
  - **Mute** keeps the follow: new promotions from that publisher go straight to Archive, unread, with no browser notification, and nothing already received moves. It asks first, shows as Muted beside the publisher, and is undone from the row menu or Subscriptions. The digest from #71 still lists a muted publisher set to it.
  - **Every row ends in a menu** with Label, Mark read, Archive, Favorite and Mute, each showing its key.
  - **Keyboard:** the shortcuts above, a searchable list on ?, and ⌘K for commands (act on the selection or focused promotion, search, save a search, go to any folder, label or view). Bulk actions keep the existing ones and add Label and Mute.
- **Deleted (owner's request, 2026-12-25):** a fifth folder tab. Delete replaces Hide in the bulk toolbar and is also in each row's menu, in both readers, in ⌘K and on #. A deleted promotion leaves every other folder and the offline copy; in Deleted it can be opened, marked read or restored, which puts it back where it was. Nothing in Deleted expires. Delete permanently, in Deleted only and with no key, asks first in an alert dialog, then deletes the delivery itself: it can’t be restored, and a send still going out doesn’t deliver it again. The publisher’s totals stay, less the star if it had one.
- **As built (issue 72):** the folders stay real tabs, with views as buttons after them. Unread is a filter in every folder but Unread itself. Add view sits beside the tabs from tablet width up; on phones, Save as view in the filter row does the same. A view's tab is current while the list shows exactly what it keeps, and Remove view then replaces Save as view. Shortcuts pause while the reading pane is open, as it has its own actions.

### 25 — Installable app and offline reading

- **Date:** 2026-11-16
- **Issue:** #73. All three options share the mock state (design 02's inbox, with the promotions already opened kept on the device, an online switch and changes waiting to sync), the offline-aware inbox table, the reader sheet and the install steps (`designs/25-installable-app/parts/`). Every option keeps each promotion you open on the device, opens only those offline, and holds changes made offline until the connection is back. Install is a button where the browser offers one (Chrome, Edge, Android) and steps for Safari on iPhone and iPad, which has none. Controls at the bottom right switch between each option's screens.
- **Options:**
  1. [`designs/25-installable-app/option-1.tsx`](../../designs/25-installable-app/option-1.tsx) — Kept as you read: nothing to manage; Install app in the header opens a short popover; offline, a bar says so, unopened promotions stay listed but greyed, and waiting changes are counted, then confirmed once synced.
     - Mobbin: [Base — get the mobile app](https://mobbin.com/screens/54a9d37e-f506-441e-a095-3948604f9df1) — install offered small and out of the way, never blocking the page
     - Mobbin: [Podia — disconnected](https://mobbin.com/screens/9aa533e5-2042-4aaf-9470-097fef5f080c) — a plain bar inside the page saying you're disconnected and what that means
     - Mobbin: [Docusign — sync pending](https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc) — "Sync pending" on the row itself, so you see which change is waiting
     - Mobbin: [Matter — sync complete](https://mobbin.com/screens/a74513f3-68dd-43b9-91ba-a3285a271b7d) — a short note when syncing finishes, then out of the way
  2. [`designs/25-installable-app/option-2.tsx`](../../designs/25-installable-app/option-2.tsx) — An On this device folder: a fifth tab listing what's kept, its size and Remove all; install offered once as a card above the list; offline, the other folders wait for the connection.
     - Mobbin: [Singapore Airlines — downloaded](https://mobbin.com/screens/e62c023c-202c-4d8c-a56a-d0c51398ca65) — Downloaded as a tab beside All, with how much is stored and Delete all on one line
     - Mobbin: [Headspace — available offline](https://mobbin.com/screens/43d841d6-90be-4f12-8082-874271af24ea) — "Available offline" as its own list, cleared with one button
     - Mobbin: [Notion — desktop app](https://mobbin.com/screens/09c6a582-6d39-42ff-a9ed-b1a7ee39cc8e) — the app offered once, with what it adds as a short list, and a way to skip
     - Mobbin: [Docusign — sync pending](https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc) — "Sync pending" on the row itself
  3. [`designs/25-installable-app/option-3.tsx`](../../designs/25-installable-app/option-3.tsx) — A sync status in the header: Up to date or Offline with changes waiting, opening a panel with the connection, what's on this device, each waiting change and when it last synced; offline, the list shows only this device; Get the app opens steps for each browser.
     - Mobbin: [Crouton — sync status](https://mobbin.com/screens/2ec1d29c-8a03-4e15-9022-bdbc2c9de4dd) — sync status as a short list: account, storage, items in the cloud, items on device
     - Mobbin: [talabat — add to home screen](https://mobbin.com/screens/2f68839e-8d97-493c-934f-6d0a0686860b) — numbered steps for the iPhone home screen, one action each
     - Mobbin: [Arc Search — home screen](https://mobbin.com/screens/6f3c045d-a951-49f7-9abd-b6073570e1eb) — one clear reason to install up top, with Maybe later beside the main button
     - Mobbin: [Qantas — not connected](https://mobbin.com/screens/18f77caf-19d5-4199-98b4-a36f34096d23) — offline said once, plainly, without replacing what you can still use
- **Pick:** Option 1. Built as: [`designs/25-installable-app/option-1.tsx`](../../designs/25-installable-app/option-1.tsx)
- **Reason:** Owner's choice on 2026-11-16, with the install popover's tabs fixed to fit ("Chrome or Edge" and "iPhone or iPad"; Android is named in the text under the first).
- **What this settles:**
  - **Nothing to manage.** Each promotion you open is kept on that device, with its images, so it opens offline. Promotions you haven't opened aren't downloaded ahead.
  - **Install app** sits in the inbox header while the app isn't installed. Its popover says what you get (its own window, offline reading of what you've opened, notifications like any app), then installs through the browser where it can, or shows the Share, Add to Home Screen steps on iPhone and iPad.
  - **Offline**, a bar under the folders says so and that opened promotions still open. Unopened ones stay in the list, greyed, marked Not on this device, and don't open. An open promotion offline says it's the copy on the device and that links open once you're back.
  - **Changes made offline** (read, unread, favorite, archive) apply on the device straight away, say Waiting to sync on their row, are counted in the bar, and are sent when the connection returns; a short note then says how many synced.

### 26 — Countdown component

- **Date:** 2026-11-29
- **Issue:** #76, the first interactive component (PR 6). All three options share a mock clock that really ticks and a sample Alder & Oak promotion, with a "For designers" panel beside it listing the props, custom properties, `::part()` names and a sample of the designer's CSS (`designs/26-countdown/parts/`). Controls at the bottom right switch between Counting, Last minutes, Ended, Reduced motion and Styled by the designer. Every option gives screen readers `role="timer"` with a label in whole units that changes at most once a minute, stops updating off screen, and shows ended text with one `ended` event when it ends.
- **Options:**
  1. [`designs/26-countdown/option-1.tsx`](../../designs/26-countdown/option-1.tsx) — Tiles for each unit: days, hours, minutes and seconds each in a tile with its label under it; days drop off when none are left; the accent color in the last hour; numbers slide in unless motion is reduced; ended text replaces the tiles.
     - Mobbin: [Flodesk — email countdown block](https://mobbin.com/screens/02f3dc8a-42d8-4291-a0f1-450d9b5bf4ad) — four units in a row with small uppercase labels under the numbers, inside an email
     - Mobbin: [Best Buy — deal of the day](https://mobbin.com/screens/c6c6542c-e6cc-4bdb-aa16-26c5a9f3aab6) — each number in its own dark tile, with the unit under it
     - Mobbin: [Swiggy — flash sale](https://mobbin.com/screens/b50167a6-96ba-4ea8-8a3e-bb9b5d6267a5) — tiles joined into one block that sits on the promotion's artwork
     - Mobbin: [Uxcel — discount offer](https://mobbin.com/screens/165ede79-21ff-4a81-adda-68a942c39c21) — days shown only while there are some, and the timer between the offer and its button
  2. [`designs/26-countdown/option-2.tsx`](../../designs/26-countdown/option-2.tsx) — A band across the top: one line, "Ends in 2d 04h 13m", as a band or inline; minutes until the last hour, then seconds and the accent color with "Hurry, ends in 4:58"; a dot pulses unless motion is reduced.
     - Mobbin: [Codecademy — ends soon banner](https://mobbin.com/screens/671e6416-420b-4da7-86cb-b5898151d3ff) — the countdown as a band across the top, with the offer beside it
     - Mobbin: [Shop — special offer](https://mobbin.com/screens/6bf37a0e-818a-4cbd-926d-4597fd5b7b8b) — a tinted strip with "your special offer ends in" and the time in bold
     - Mobbin: [Temu — weekend flash sale](https://mobbin.com/screens/5c04090f-fe1a-43d3-907b-eb28ab344e52) — a short "Ends in" with the numbers inline, small enough to sit by a heading
     - Mobbin: [Etsy — cart](https://mobbin.com/screens/d5036f13-895e-430a-b336-acb25427dd4c) — "Sale ends in" as one line of colored text, not a block of its own
  3. [`designs/26-countdown/option-3.tsx`](../../designs/26-countdown/option-3.tsx) — The deadline, with a bar: the deadline in the reader's own time, what is left in whole units and a bar for how much of the sale has gone; nothing changes faster than once a minute.
     - Mobbin: [Navan — time left to book](https://mobbin.com/screens/adcb5dcd-e39f-42f6-97ea-70e82da369fc) — time left in a quiet tinted panel, with a sentence on what happens when it runs out
     - Mobbin: [GetYourGuide — cart hold](https://mobbin.com/screens/3e9f4aae-add7-4646-82e8-1f39eea9ec32) — a small note with a clock icon and the time in plain words
     - Mobbin: [Uniswap — auction](https://mobbin.com/screens/80c963a6-fe5e-4371-abd1-01721c08bc00) — "ends in 5d 8h 7m" with no seconds, and a progress bar for how far along it is
     - Mobbin: [Klook — awaiting payment](https://mobbin.com/screens/c7d634f7-7bd4-4067-a492-9db0de516196) — the deadline next to the action it is about
- **Pick:** Option 1. Built as: [`designs/26-countdown/option-1.tsx`](../../designs/26-countdown/option-1.tsx)
- **Reason:** Owner's choice on 2026-11-29.
- **What this settles:**
  - **Tiles for each unit**, each with its label under it: Days, Hours, Minutes, Seconds. Days drop off when there are none left. A `units` prop can end the clock at minutes for a calmer one.
  - **The last hour** turns the tiles the accent color. Nothing else changes, and nothing is announced.
  - **Motion:** each new number slides in; with reduced motion it changes in place.
  - **Ended:** the designer's ended text replaces the tiles, the rest of the promotion stays, and the component reports one `ended` event.
  - **Props:** `endsAt` (date and time with its time zone, the new `datetime` prop type), `label` (text, 40), `endedText` (text, 120), `units` (enum).
  - **Styling:** custom properties `--countdown-tile-bg`, `--countdown-tile-fg`, `--countdown-accent`, `--countdown-radius`, `--countdown-font`, and parts `unit`, `value`, `label`, `ended`. Built with a `heading` part for the label above the tiles, `final` added to `value` in the last hour, and an optional `unitLabels` prop for promotions not in English.

### 27 — Carousel component

- **Date:** 2026-11-29
- **Issue:** #76, the second interactive component (PR 7). All three options share five slides from a sample Alder & Oak promotion and a "For designers" panel beside it listing the props, events, custom properties, `::part()` names and a sample of the designer's CSS (`designs/27-carousel/parts/`). Controls at the bottom right switch between Browsing, Narrow pane (360 pixels), Reduced motion and Styled by the designer, and a line under the promotion shows the events it would report. No option moves by itself; every control is a button named for what it does, images keep their alt text, and a slide's link opens only on the reader's click.
- **Options:**
  1. [`designs/27-carousel/option-1.tsx`](../../designs/27-carousel/option-1.tsx) — One slide at a time: one wide image with round arrows on its edges, dots and "2 of 5" under it, and the title, caption and link below the image; the arrows stop at each end; slides slide unless motion is reduced.
     - Mobbin: [Expedia — room photos](https://mobbin.com/screens/b61b9d97-93dd-494a-8116-079e45d34837) — a rounded image the width of the content, with small round arrows on its edges
     - Mobbin: [Navan — hotel photos](https://mobbin.com/screens/6044a8ab-0390-4795-8232-3b1f89c4a2a4) — a quiet count under the image instead of a long row of dots
     - Mobbin: [Unity — asset gallery](https://mobbin.com/screens/69d28666-3e76-47ce-9ead-a922a78f7dcc) — dots and the count together, centred under the image
     - Mobbin: [Hers — product page](https://mobbin.com/screens/460f43c8-4009-40ef-a09f-cc37eef69f5a) — controls kept small and low so the product photo stays the point
  2. [`designs/27-carousel/option-2.tsx`](../../designs/27-carousel/option-2.tsx) — A row of cards: cards the reader swipes or scrolls, the next one peeking in at the edge, each with its image, title, caption and link; round arrows beside the label above the row; cards snap into place.
     - Mobbin: [UNIQLO — people also viewed](https://mobbin.com/screens/4532c33a-ec94-446f-be03-1145dc85ded6) — a row of product cards with the next one cut off at the edge, inviting a swipe
     - Mobbin: [Shop — top rated](https://mobbin.com/screens/c7843a19-a6c4-4874-b714-b2ed852a40ba) — rounded cards with the image on a tinted ground and short text under it
     - Mobbin: [Apple Store — for you](https://mobbin.com/screens/83209a2c-4782-4d86-b403-8be7b41a8165) — a heading over a row of large cards, one product filling most of the width
     - Mobbin: [Instacart — customers also considered](https://mobbin.com/screens/9947fc6f-7a02-4227-8f5c-3c55834ddb59) — small round previous and next arrows at the end of the row's heading, not over the cards
  3. [`designs/27-carousel/option-3.tsx`](../../designs/27-carousel/option-3.tsx) — A big image with thumbnails: one large image with its count in the corner and a strip of thumbnails under it, each a button to its slide; small arrows on the image.
     - Mobbin: [Etsy — listing](https://mobbin.com/screens/6e8d5e11-bf80-482a-8f64-cb5d9e8f3008) — thumbnails beside the main image as a way in, with round arrows on the image too
     - Mobbin: [lululemon — product page](https://mobbin.com/screens/5cc6a179-a109-42a1-a165-030d2737e18a) — a row of small thumbnails under the image, the current one marked
     - Mobbin: [Dollar Shave Club — product page](https://mobbin.com/screens/1ff8560b-a81e-44f1-a8e0-52380d67bd9e) — square thumbnails in an even strip the width of the image
     - Mobbin: [adidas — product gallery](https://mobbin.com/screens/da4350ea-1c88-4c41-b22b-ff7d07408ee0) — plain arrows and a thumbnail strip, with the image doing the talking
- **Pick:** Option 2. Built as: [`designs/27-carousel/option-2.tsx`](../../designs/27-carousel/option-2.tsx)
- **Reason:** Owner's choice on 2026-11-29.
- **What this settles:**
  - **A row of cards** the reader swipes or scrolls, with snap points, the next card peeking in at the edge so it is plain there is more.
  - **Arrows** beside the label above the row, for mouse and keyboard; each moves the row one card. With reduced motion they jump instead of gliding; swiping is the reader's own motion and stays.
  - **Where the reader is:** the card nearest the start of the row is the current one, and at the end of the row the last card is. Moving past the first card reports one `browsed` event; opening a card's link reports one `opened` event and asks the app, through the bridge, to open it in a new tab.
  - **Props:** `label` (text, 60, shown above the row and naming the carousel), `slides` (list, 2 to 10: `image`, `alt` (text, 160), `title` (text, 60), optional `caption` (text, 120), `link` (https) and `linkText` (text, 30)), `aspect` (enum: landscape, square, portrait) and `perView` (enum: one and a bit, or two and a bit on a wide pane).
  - **Styling:** custom properties `--carousel-card-bg`, `--carousel-control-bg`, `--carousel-control-fg`, `--carousel-radius`, `--carousel-gap`, `--carousel-font`, and parts `heading`, `slide`, `image`, `title`, `caption`, `link`, `previous`, `next`.

### 28 — Accordion component

- **Date:** 2026-11-29
- **Issue:** #280, the third interactive component. All three options share four questions from a sample Alder & Oak promotion, each answer rich text with bold, a list or a link, and a "For designers" panel beside it listing the props, events, custom properties, `::part()` names and a sample of the designer's CSS (`designs/28-accordion/parts/`). Controls at the bottom right switch between Reading, Narrow pane (360 pixels), Reduced motion and Styled by the designer, and a line under the promotion shows the events it would report. Every option is native `<details>` and `<summary>`, so each question is a button the reader reaches with Tab and screen readers hear whether it is open.
- **Options:**
  1. [`designs/28-accordion/option-1.tsx`](../../designs/28-accordion/option-1.tsx) — Divided rows: full-width rows divided by hairlines, a bold question with a chevron at its end that turns when the answer opens; several answers open at once.
     - Mobbin: [Tripadvisor — achievements FAQ](https://mobbin.com/screens/35ea2f51-0bb3-4f1c-b970-e822f849a644) — bold questions in full-width rows with hairlines, the answer in plain text under its row
     - Mobbin: [Beli — FAQ](https://mobbin.com/screens/4075adf2-b705-466b-9944-4011513ba009) — a chevron at the end of each question that turns to point up when it is open
     - Mobbin: [IKEA — rewards FAQ](https://mobbin.com/screens/e52d2f35-255b-4bd5-ac13-64aa0c45a2bb) — long questions wrapping onto two lines, with the chevron staying at the end
     - Mobbin: [Chime — SpotMe FAQ](https://mobbin.com/screens/429caf0e-1a6b-4069-8b16-db0073f4cdfa) — several answers open at once, each under its own question
  2. [`designs/28-accordion/option-2.tsx`](../../designs/28-accordion/option-2.tsx) — Separate cards: each question in its own rounded card with space between; the open card takes a soft tint; several answers open at once.
     - Mobbin: [Alan — referral FAQ](https://mobbin.com/screens/f35c6e5e-a199-45d1-a92d-2cd05ca89401) — separate rounded cards for each question, the open one tinted with its answer inside
     - Mobbin: [Deel — FAQs](https://mobbin.com/screens/f0de1a05-e4e8-4ff5-a044-ef66f071a9e5) — cards with a light border and generous padding, the chevron at the end of the question
     - Mobbin: [Zip — FAQs](https://mobbin.com/screens/0e8de6d6-0250-4da3-9b76-62aa138b4caf) — a tinted ground for the open answer, with the answer's text in the card under its question
     - Mobbin: [Flo — common questions](https://mobbin.com/screens/d85ff12c-19f5-4638-b197-f0df8e53c506) — a short heading over the cards naming what the questions are about
  3. [`designs/28-accordion/option-3.tsx`](../../designs/28-accordion/option-3.tsx) — Product details: short headings in small capitals between firm rules, a plus that becomes a minus; one answer open at a time.
     - Mobbin: [H&M — product page](https://mobbin.com/screens/ad8f75af-fe81-4910-8cd9-594012290f75) — short headings in capitals with a plus at the end, between thin rules
     - Mobbin: [On — product page](https://mobbin.com/screens/27cc38cc-9f07-4288-80fc-67c304bfe9d5) — darker rules above and below the whole list, setting it apart from the page
     - Mobbin: [UNIQLO — product page](https://mobbin.com/screens/e6229478-45e6-48cb-8c75-3917b2a11af5) — delivery and returns as sections of their own, closed until the reader asks
     - Mobbin: [Vestiaire Collective — listing](https://mobbin.com/screens/92d3ecc0-c19a-4360-969e-0cd8e3adb692) — one section open with its text under the heading, the others closed below it
- **Pick:** Option 2. Built as: [`designs/28-accordion/option-2.tsx`](../../designs/28-accordion/option-2.tsx)
- **Reason:** Owner's choice on 2026-11-29.
- **What this settles:**
  - **Separate cards**, one for each question, with space between and the whole question as the target. The open card takes a soft tint and its chevron turns.
  - **Several answers open at once** by default; `allowMultiple` set to false keeps one open at a time. `openFirst` starts the first answer open.
  - **Motion:** the chevron turns and the tint fades in; with reduced motion both change at once. The answer always appears in place, with nothing sliding.
  - **Answers** are rich text, sanitized when the promotion is stored. A link in an answer behaves like any link in the promotion's HTML.
  - **Reports:** one `expanded` event, the first time the reader opens an answer. Which answer is never sent.
  - **Props:** `label` (text, 60, optional: a heading above the cards and the name of the region), `items` (list, 2 to 12: `title` (text, 100) and `body` (rich text, 2,000)), `openFirst` (boolean), `allowMultiple` (boolean).
  - **Styling:** custom properties `--accordion-card-bg`, `--accordion-open-bg`, `--accordion-border`, `--accordion-radius`, `--accordion-gap`, `--accordion-font`, and parts `heading`, `item`, `summary`, `marker`, `body`.

### 29 — Interactive promotions in the studio

- **Date:** 2026-11-30
- **Issue:** #77, the studio side of interactive promotions. All three options build on the editor picked in design 07 (option 4) and share a sample Alder & Oak draft with a countdown and an accordion placed, its static version, a props form for each component, the problems and what the runtime did, a "For designers" section with the chosen component's custom properties, `::part()` names, events and static-version guidance, and a Publish panel that blocks publishing until every prop passes and the static version is written (`designs/29-studio-interactive/parts/`). Controls at the bottom right switch between Editing, A prop to fix, No static version and Component withdrawn. A prop that fails its schema leaves every slot empty in the preview, as the runtime refuses the whole manifest; a withdrawn component sends the preview to the static version, as readers would get.
- **Options:**
  1. [`designs/29-studio-interactive/option-1.tsx`](../../designs/29-studio-interactive/option-1.tsx) — A components panel: a panel down the right lists the components in slot order with Insert; choosing one shows its props, with "For designers" a tab away; problems at the top of the panel; Interactive and Static switch above the canvas, with a Reduced motion toggle.
     - Mobbin: [Klaviyo — email builder](https://mobbin.com/screens/9d94329c-ddd3-4cd8-bf4c-830fb142a69b) — a panel of blocks to add beside the email, each a tile with an icon and a name
     - Mobbin: [Subframe — component editor](https://mobbin.com/screens/39e3a288-f9b4-4eb2-9136-8ded8eb1cfb4) — a selected component's properties down the right, one field per prop, by its name
     - Mobbin: [Copy.ai — workflow step](https://mobbin.com/screens/fb185c31-5e75-4d03-ad8a-021c8a8b10d3) — the problems found in a step as a red box at the top of its panel, one line each
  2. [`designs/29-studio-interactive/option-2.tsx`](../../designs/29-studio-interactive/option-2.tsx) — Tabs beside the code: Components and Static version as tabs beside HTML and CSS, each component a section of props; the preview switches between Interactive, Reduced motion and Static, with a strip of problems and a runtime log under it.
     - Mobbin: [Customer.io — email code editor](https://mobbin.com/screens/7ff655ef-4321-4fbe-9b8a-809b501ab805) — the email's versions (HTML, Text, AMP) as tabs over one code editor, and a strip of problems and checks under the preview
     - Mobbin: [Databricks — pipeline editor](https://mobbin.com/screens/bc851bab-0aaf-4cb2-a096-d2ccc6990c20) — an issues panel under the work with a count of errors, each row one issue
     - Mobbin: [Retool — app editor](https://mobbin.com/screens/acd88db5-849e-41a5-9fc5-3e1255759803) — a component's settings as stacked sections, its list of entries editable in place
  3. [`designs/29-studio-interactive/option-3.tsx`](../../designs/29-studio-interactive/option-3.tsx) — Edit it in the preview: each component outlined with its name, clicking one opens a card of its props over the canvas; Compare puts the static version beside the interactive one; problems one at a time along the bottom of the canvas; Insert opens a palette.
     - Mobbin: [MagicPath — visual edit mode](https://mobbin.com/screens/a2a58a42-bc0d-4ad2-9832-e3510ffbbc62) — a visual edit mode over the preview, the chosen element outlined with its name and its settings in a card beside it
     - Mobbin: [Framer — canvas](https://mobbin.com/screens/582f59ab-0756-4e52-8fb1-34e79292d8f3) — the component's name in a small tab on its outline, in the canvas itself
     - Mobbin: [v0 — preview error](https://mobbin.com/screens/a745917c-fd1e-4499-be25-c4d8063802b9) — an error bar along the bottom of the preview, "1 of 2" with arrows between problems
- **Pick:** Option 1, with option 3's editing in the preview. Built as: [`designs/29-studio-interactive/chosen.tsx`](../../designs/29-studio-interactive/chosen.tsx)
- **Reason:** Owner's choice on 2026-11-30.
- **What this settles:**
  - **The editor stays 07's clean canvas**, with a components panel added down the right. A badge beside the name marks the promotion as interactive.
  - **Placing a component:** Insert in the panel lists the approved components from the registry, each with its version and a line on what it does. Inserting puts an empty `<unicorn-slot>` at the cursor in the HTML and the component in the same place in the list, which is numbered in slot order.
  - **Editing a component:** choose it in the panel, or click it in the interactive preview, where each component has an outline and its name on hover and the chosen one stays outlined. Its props are a form built from its registry schema, with every limit shown and each problem under its field. "For designers", a tab away, has its custom properties, `::part()` names, a CSS sample, its events and what to write in the static version.
  - **The static version** is a third tab beside HTML and CSS, sharing the CSS. When it's empty it offers to start from the interactive HTML with each slot marked for text. It's required before publishing.
  - **Previewing:** Interactive and Static switch above the canvas, with a Reduced motion toggle for the interactive version. A line under the canvas says what the runtime did: how many components are running, that it refused the manifest and nothing mounted, or that readers get the static version because a component was withdrawn.
  - **Problems** sit at the top of the panel, blocking ones first, each with Go to its field or the static version. The Publish panel lists Components, Static version, and HTML and CSS, and Continue stays off while anything blocks.

### 30 — Tabs component

- **Date:** 2026-12-24
- **Issue:** #280, the fourth interactive component. All three options share the details of one table from a sample Alder & Oak promotion (materials, sizes, delivery, care, returns), each panel rich text, and a "For designers" panel beside it listing the props, events, custom properties, `::part()` names and a sample of the designer's CSS (`designs/30-tabs/parts/`). Controls at the bottom right switch between Reading, Narrow pane (360 pixels), Reduced motion and Styled by the designer, and a line under the promotion shows the events it would report. Every option is a real tab list: the arrow keys, Home and End move between tabs and show each one, and the component is always as tall as its longest panel, so nothing below it moves.
- **Options:**
  1. [`designs/30-tabs/option-1.tsx`](../../designs/30-tabs/option-1.tsx) — Underlined row: the tabs as plain words in one row over a hairline, a firm line under the chosen one that slides to the next. With more tabs than fit, the row scrolls sideways and fades at the edge. The quietest, and the one that holds the most tabs.
     - Mobbin: [ZARA — product contents](https://mobbin.com/screens/4e9f7965-a073-45f7-9bab-8915c6909410) — plain text tabs in one row above the details of a product, the chosen one in heavier type
     - Mobbin: [Erewhon — product details](https://mobbin.com/screens/3a8cb035-47fa-462d-8487-fe38ce3dc002) — a thin line under the chosen tab only, the other tab in grey
     - Mobbin: [Ro — product page](https://mobbin.com/screens/9e78b9a2-dbee-4a5e-a961-b58e268776d6) — a hairline under the whole row, with a thicker bar on it under the chosen tab
     - Mobbin: [Tripadvisor — tour details](https://mobbin.com/screens/2ccad18a-fda6-4012-b821-e44e697ca6e7) — a row too long for the phone that scrolls sideways, cut off at the edge so the reader sees there is more
  2. [`designs/30-tabs/option-2.tsx`](../../designs/30-tabs/option-2.tsx) — Segmented control: two to four short names sharing one rounded track, the chosen one a raised tile that slides across. Every choice is always in view and easy to tap, but names have to stay short.
     - Mobbin: [Cash App — transfers](https://mobbin.com/screens/71b5c8ff-9548-4d6f-ad60-1f046ff47414) — a rounded grey track across the full width, the chosen half white, over a panel of text and a list
     - Mobbin: [Jobber — view options](https://mobbin.com/screens/2764ce79-bb9b-4ead-bb52-cd56dc495945) — several short names sharing one track, the chosen one a raised white tile
     - Mobbin: [Apple Fitness — weekly schedule](https://mobbin.com/screens/01e6de48-395e-4adf-b282-750de5fc5095) — three equal segments with the content starting straight under them
     - Mobbin: [Atoms — daily lessons](https://mobbin.com/screens/7037a1be-5169-4544-93f1-cd0af9daaaf3) — a warm neutral track on an off-white page, with no colour needed to show the choice
  3. [`designs/30-tabs/option-3.tsx`](../../designs/30-tabs/option-3.tsx) — List beside the panel: the names in a list down the side, the chosen one marked, with its panel alongside. Room for longer names and up to eight of them. On a narrow pane the list becomes a row of pills above the panel.
     - Mobbin: [Intercom — feature list](https://mobbin.com/sites/sections/fe15fe44-d336-4234-9780-e70800155eb1) — names in a list divided by hairlines, the chosen one dark with a mark at its start, its content alongside
     - Mobbin: [Ada — top features](https://mobbin.com/sites/sections/9b10b8f3-262e-497f-9d9a-6dabc7e14593) — a short vertical list where the chosen name is filled in and changes what is beside it
     - Mobbin: [Sonos — content services](https://mobbin.com/screens/c67331c3-0a11-4971-b098-f1144046f003) — on a phone, a row of pills that scrolls sideways, the chosen one solid black
- **Pick:** Option 1. Built as: [`designs/30-tabs/option-1.tsx`](../../designs/30-tabs/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **An underlined row:** the names as plain words over a hairline, a firm line under the chosen one. The first tab is chosen to start with.
  - **Height:** always as tall as the longest panel, so nothing below it moves when the reader changes tab.
  - **Narrow panes:** the row scrolls sideways and fades at whichever edge has more; a chosen tab is brought clear of the fade.
  - **Motion:** the line slides and the panel fades in; with reduced motion both change at once.
  - **Reports:** one `switched` event, the first time the reader chooses another tab. Which tab is never sent.
  - **Props:** `label` (text, 60: for screen readers, not shown) and `items` (list, 2 to 8: `title` (text, 30) and `body` (rich text, 2,000)).
  - **Styling:** custom properties `--tabs-color`, `--tabs-active-color`, `--tabs-line`, `--tabs-indicator`, `--tabs-gap`, `--tabs-font`, and parts `list`, `tab`, `indicator`, `panel`.

### 31 — Quiz component

- **Date:** 2026-12-24
- **Issue:** #280, the fifth interactive component. All three options ask the same three questions from a sample Alder & Oak promotion and match the reader to one of four tables, with a "For designers" panel beside it listing the props, events, custom properties, `::part()` names and a sample of the designer's CSS (`designs/31-quiz/parts/`). Controls at the bottom right switch between Reading, Narrow pane (360 pixels), Reduced motion and Styled by the designer, and a line under the promotion shows the events it would report. In every option answers go by position (the first answer points to the first result), the result picked most often wins, answers never leave the frame, and the quiz keeps one height throughout.
- **Options:**
  1. [`designs/31-quiz/option-1.tsx`](../../designs/31-quiz/option-1.tsx) — One question at a time: one question with its answers as full-width rows, a bar in segments above it, and Back and Next under it. Nothing moves until the reader presses Next, so a wrong tap costs nothing. It needs no pictures and has the most room for long answers.
     - Mobbin: [Calm Sleep — sleep questions](https://mobbin.com/screens/54b48274-453e-4f41-af46-17445bf27172) — answers as full-width rows with a round mark at the end, the chosen one outlined and ticked, and Next under them
     - Mobbin: [SKIMS — style quiz](https://mobbin.com/screens/504fbea0-a4bc-4dfa-a159-206ed4012e1a) — a bar with one segment for each question, and Continue greyed out until one is chosen
     - Mobbin: [Speechify — quiz](https://mobbin.com/screens/7098210e-e083-4635-badd-e77692e3474c) — “Question 2 of 10” in small grey type over the question
     - Mobbin: [Amazon Shopping — skin care results](https://mobbin.com/screens/8a76bb41-a051-4605-af80-1474aaba217c) — the result in place of the questions, with a quiet link to take the quiz again
  2. [`designs/31-quiz/option-2.tsx`](../../designs/31-quiz/option-2.tsx) — Picture cards: one question at a time, each answer a card with a picture. One tap chooses and moves on, so three questions take three taps. The most inviting, but the designer has to supply a picture for every answer.
     - Mobbin: [Amazon Shopping — skin care quiz](https://mobbin.com/screens/a332d434-2e2e-4ceb-b34f-cff2ca6c3e08) — four outlined cards, two by two, each a simple drawing over its name, with “1 / 8” and a thin line above the question
     - Mobbin: [Tock — culinary personality](https://mobbin.com/screens/3e78187d-72b8-4844-aec3-6df3287e079b) — plain line drawings in one style, so the answers read as a set
     - Mobbin: [Shop — pick a pair](https://mobbin.com/screens/743d9c5b-419a-44aa-9639-89978655e843) — “Tap one”: the tap itself is the answer, with no button to confirm it
     - Mobbin: [Warby Parker — quiz results](https://mobbin.com/screens/76f48f23-f647-4d14-838e-6d60b7199428) — the result as one large picture of the product with its name under it
  3. [`designs/31-quiz/option-3.tsx`](../../designs/31-quiz/option-3.tsx) — All on one page: every question in view at once, answers as short pills, and the result in a box under them that fills in after the last answer. Readers see how short it is, and can change one answer and watch the result change. Best for two or three quick questions.
     - Mobbin: [Patreon — interests](https://mobbin.com/screens/a9f5c3a1-d4b0-4266-9546-d23cc1a5c9c3) — several headed groups of outlined pills on one page, the chosen ones solid black
     - Mobbin: [Cosmos — interests](https://mobbin.com/screens/526d39a3-4416-4756-88df-5aedc49d8f99) — a count of the answers so far at the bottom, “3 / 3”
     - Mobbin: [Hims — consultation results](https://mobbin.com/screens/6ad7b868-2243-49ad-8510-8249fa532447) — the reader’s answers still in view as pills right above the product they led to
- **Pick:** Option 1. Built as: [`designs/31-quiz/option-1.tsx`](../../designs/31-quiz/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **One question at a time:** answers as full-width rows, a bar in segments above. Choosing moves nothing; Next moves on, and Back keeps every answer.
  - **The result:** the first answer of every question points to the first result, the second to the second. The one chosen most often wins; in a tie, the earliest answer decides. Start over clears everything.
  - **Height:** always as tall as the tallest question or result, so nothing below it moves.
  - **Narrow panes:** the result's image moves above its text.
  - **Motion:** questions fade and the bar fills; with reduced motion both change at once.
  - **Reports:** `started` with the first answer and `finished` with the first result, once each. Answers and the result are never sent.
  - **Props:** `title` (text, 80), `questions` (list, 1 to 6: `text` (text, 120) and `answers` (list, 2 to 4: text, 60)), `results` (list, 2 to 4: `title` (text, 60), `text` (text, 300), `link`, `linkText` (text, 40), optional `image` and `alt` (text, 160)) and, added in the build for promotions not in English, optional `labels` (`progress`, `back`, `next`, `finish`, `match`, `restart`).
  - **Styling:** custom properties `--quiz-color`, `--quiz-muted`, `--quiz-line`, `--quiz-accent`, `--quiz-on-accent`, `--quiz-soft`, `--quiz-radius`, `--quiz-font`, and parts `heading`, `progress`, `question`, `answer`, `back`, `next`, `result`, `image`, `link`, `restart`.

### 32 — Before-and-after slider

- **Date:** 2026-12-24
- **Issue:** #280, the sixth and last interactive component. All three options show the same two pictures of an oak table, worn and then restored, in a sample Alder & Oak promotion, with a "For designers" panel beside it listing the props, the event, custom properties, `::part()` names and a sample of the designer's CSS (`designs/32-before-and-after/parts/`). Controls at the bottom right switch between Reading, Narrow pane (360 pixels), Reduced motion and Styled by the designer, and a line under the promotion shows the event it would report. In every option the pictures share one frame, the component keeps one height, and how far the reader moved it is never sent.
- **Options:**
  1. [`designs/32-before-and-after/option-1.tsx`](../../designs/32-before-and-after/option-1.tsx) — Drag the divider: the two pictures share one frame, split by a white line with a round handle. The reader drags the line, or taps anywhere on the picture to bring it there. It takes the least room and is the kind most readers know, but the line and handle always cover a little of the picture.
     - Mobbin: [Photoroom](https://mobbin.com/screens/c81968f1-67c1-4652-bd13-bf8595e8605c) — both versions of a photo in one frame, cut by a straight line that starts in the middle
     - Mobbin: [Hers](https://mobbin.com/screens/dc7b6682-eff4-4591-be82-a6d5d9fd6f62) — a small white pill in the corner of each half, naming it
     - Mobbin: [Butter](https://mobbin.com/sites/sections/3e1db400-2e9f-477c-bdc7-f9209d245ca5) — a thin white line down the full height of what it cuts, with its marker in white too
  2. [`designs/32-before-and-after/option-2.tsx`](../../designs/32-before-and-after/option-2.tsx) — Slider under the picture: the same split picture with only a thin line on it, and the control below: a wide track between “Before” and “After”, with room for a sentence on each side. A finger never covers the picture or gets in the way of scrolling, and there is a place for words, but it is the tallest option.
     - Mobbin: [Photoroom](https://mobbin.com/screens/581c0f2a-743c-4464-bb1a-c5ac3c2c2625) — a thick rounded track with a large white knob under the picture, between the words Before and After
     - Mobbin: [Canva](https://mobbin.com/screens/7c27899a-7b1e-4178-92c6-7c985ed42764) — the picture left clear, with the slider in its own area below it
     - Mobbin: [Yazio](https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664) — a caption under each half of the picture, in small grey type
  3. [`designs/32-before-and-after/option-3.tsx`](../../designs/32-before-and-after/option-3.tsx) — Two buttons: one whole picture at a time, and a switch between Before and After under it. A tap fades one into the other, so the change shows in place, over the whole picture. No dragging at all, and the easiest to use with one hand or a switch device, but readers can't look at both at once.
     - Mobbin: [Google Arts & Culture](https://mobbin.com/screens/379dc3f4-fcff-4a8a-a4cb-3e5a3356dfce) — two joined buttons that change how one picture is shown, the chosen one filled
     - Mobbin: [Depop](https://mobbin.com/screens/6ddbe876-edc9-4d7b-ba12-90646da8aa7f) — a grey switch as wide as the picture above it, the chosen part raised in white
     - Mobbin: [Yazio](https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664) — plain Before and After as the only words the pictures need
- **Pick:** Option 1. Built as: [`designs/32-before-and-after/option-1.tsx`](../../designs/32-before-and-after/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **Drag the divider:** both images in one frame, split by a white line with a round handle. The reader drags anywhere on it, or taps to bring the line there. Before is always on the left.
  - **Touch:** a sideways drag moves the line; an up or down swipe scrolls the promotion and never moves it. Changed in the build: dragging is handled by the component, not the browser's range input, which some phones move only by its thumb. The range input is still there for the keyboard and screen readers.
  - **Keyboard:** the arrow keys move the line by 5%, and Home and End show one whole image.
  - **Labels:** a small white label in each image's corner, cut with its image.
  - **Motion:** none of its own.
  - **Reports:** `compared` the first time the reader moves the line, once. How far is never sent.
  - **Props:** `title` (text, 80), `before` and `after` (each `image`, `alt` (text, 160) and optional `label` (text, 24)), and optional `aspect` (`landscape`, `square` or `portrait`) and `start` (whole number, 10 to 90, 50 if left out).
  - **Styling:** custom properties `--compare-color`, `--compare-accent`, `--compare-on-accent`, `--compare-radius`, `--compare-font`, and parts `heading`, `image`, `label`, `divider`, `handle`.

### 33 — Segments from declared preferences

- **Date:** 2026-12-24
- **Issue:** #79, the first of its three parts (then A/B subjects and recurring campaigns). Each option shows both sides, for Alder & Oak: the subscriber saying what they want, and the brand sending to them from a new "Who is it for?" step in the Publish panel (`designs/33-segments/parts/`). Controls at the bottom right switch between the screens. In every option a segment uses only what people chose themselves, never opens or clicks; brands see totals, never names; and a count under ten people is shown as "Fewer than 10", as on the analytics screens. All numbers are made up.
- **Options:**
  1. [`designs/33-segments/option-1.tsx`](../../designs/33-segments/option-1.tsx) — Topics from each brand: each brand lists up to eight topics it writes about. Following asks “Everything, or only some topics?”, and Subscriptions lets you change it. The brand sends to everyone or to some topics, and people who never chose still get everything. The clearest for readers and in the brand’s own words, but each brand has to write its topics.
     - Mobbin: [1Password](https://mobbin.com/screens/9fae8e29-e77b-43c2-b467-024cf1f3b6db) — one bordered list of topics, each a checkbox, a name and a line on what it is
     - Mobbin: [Square](https://mobbin.com/screens/212a7ddd-dea8-4458-8175-81e12c0c6198) — everyone or a part of them as two cards, with the total audience under them
     - Mobbin: [Maze](https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9) — one control for all of it above the separate ones
  2. [`designs/33-segments/option-2.tsx`](../../designs/33-segments/option-2.tsx) — Interests, once for every brand: the subscriber picks interests once, from a list Unicorn Email writes, and chooses which brands may use it. Brands set nothing up and pick from the same list when sending. The least work for everyone, but the words are general, and one list is shared with many brands.
     - Mobbin: [Etsy](https://mobbin.com/screens/73324e9a-8d31-41be-a056-3473c0b2c84f) — interests as chips under plain headings, the chosen ones filled dark
     - Mobbin: [Amazon Alexa](https://mobbin.com/screens/9ec5821f-de9a-42b1-9f11-5733bbb0794a) — a real button for not now beside the main one, so nobody is pushed into it
     - Mobbin: [Klaviyo](https://mobbin.com/screens/e16e0914-cc25-4e76-ac06-27ae9f05caaa) — each group’s size beside its name, and one estimated total
  3. [`designs/33-segments/option-3.tsx`](../../designs/33-segments/option-3.tsx) — Ask, then save groups: a brand asks up to three questions of new followers, who can skip. In an Audience page it combines the answers into named groups, and sends to one by name. It says the most about an audience and is the only one that can combine answers, but it is the most work, and people who skip are left out of every group.
     - Mobbin: [SHEIN](https://mobbin.com/screens/94e1b45f-3940-4c14-9f7c-cc34649ac8fa) — a few short questions on one card, each with its answers as buttons, and one Save
     - Mobbin: [Churnkey](https://mobbin.com/screens/b63b2aff-d7c2-4a77-bd50-73b17c4c7934) — name the group first, then its conditions, each read as a sentence
     - Mobbin: [Fresha](https://mobbin.com/screens/fb239504-a608-4450-a84a-91a2ac5dc9ff) — saved groups as a list to pick one from, each with a line on who is in it
- **Pick:** Option 1. Built as: [`designs/33-segments/option-1.tsx`](../../designs/33-segments/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **Topics:** a brand lists up to eight, each a name (40) and what it covers (80), on a new Topics page in the studio. A brand with none looks and works as before, on every screen.
  - **Following:** “Everything, or only some topics?”, asked in the follow dialog and changed later in Subscriptions. At least one topic; for nothing at all, unfollow.
  - **Who gets what:** a send by topic goes to followers who chose one of its topics and to everyone who gets everything. A send to everyone reaches every follower, whatever they chose. Added in the build: the subscriber is told so.
  - **Numbers:** publishers see totals, never who chose what, and nothing under ten. Added in the build: totals of a send by topic are rounded down to a ten and say “about”, because two exact totals side by side would give a small group away.
  - **Smallest group:** a send by topic needs at least ten people. A send to everyone has no minimum.
  - **Removing a topic:** added in the build, it asks first. Whoever chose it keeps their other topics; with none left they get only what goes to everyone, and Subscriptions asks them to choose again. Nobody is switched to everything.

### 34 — A/B subjects

- **Date:** 2026-12-24
- **Issue:** #79, the second of its three parts. Each option shows a promotion from Alder & Oak: writing the subjects in the Publish panel (08), and the test on the promotion's report (19). Controls at the bottom right switch between the screens. In every option who gets which subject is random, never based on what someone opened before; only totals of opens are compared, and nobody sees who opened. A test needs at least 100 people on each subject. A subject is only called the better one when the gap is more than chance (a two-proportion test at 95%); otherwise the screen says so. All numbers are made up.
- **Options:**
  1. [`designs/34-ab-subjects/option-1.tsx`](../../designs/34-ab-subjects/option-1.tsx) — Test on a few, winner to the rest: part of the audience gets A or B, and after a few hours the one opened more goes to everyone else by itself. The better subject reaches most followers and nobody has to come back, but most of them get the promotion hours later, and a small brand has too few followers to test on.
     - Mobbin: [Kajabi](https://mobbin.com/screens/e7743fa1-4f85-4c35-9757-dff7a71b7722) — one bar split into A, B and the winner’s part, and what goes out if it’s inconclusive
     - Mobbin: [beehiiv](https://mobbin.com/screens/1cad0c7c-06f9-4be5-a3a4-bcce26402b67) — the second subject opens right under the first, in the same panel
     - Mobbin: [HubSpot](https://mobbin.com/screens/c5b7f775-6430-4cac-96ee-1fdca1e4fe20) — only three settings: how many are in the test, how long it runs, and the fallback
  2. [`designs/34-ab-subjects/option-2.tsx`](../../designs/34-ab-subjects/option-2.tsx) — Half and half: everyone gets it at once, half with A and half with B, and the report says which was opened more. Nothing to set, nobody waits, and it works for the smallest brands. It teaches the brand for next time but can’t help this send: half get the weaker subject.
     - Mobbin: [Kit](https://mobbin.com/screens/f60e0adb-3b56-484b-b9a4-e7f47bd72d76) — two labelled subject fields and nothing else to fill in
     - Mobbin: [Customer.io](https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6) — an even 50/50, with each version’s share opened and the count under it
     - Mobbin: [Hootsuite](https://mobbin.com/screens/087e19fd-ca99-4e8f-8fd8-5766a90bf27f) — the two side by side, the same measures in the same order
  3. [`designs/34-ab-subjects/option-3.tsx`](../../designs/34-ab-subjects/option-3.tsx) — Test, then you choose: up to three subjects go to a small part of the audience, and the rest wait for the brand to choose one, seeing each as it looks in an inbox. The most control, but someone has to come back, and followers wait on them; after a day with no choice, A goes out.
     - Mobbin: [Klaviyo](https://mobbin.com/screens/5def8815-dfc9-43ae-9ff2-b383c9ed5625) — choosing the winner by hand, with a last look that says the test ends there
     - Mobbin: [Customer.io](https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6) — a button to pick a winner beside each version while the test runs
     - Mobbin: [Shopify](https://mobbin.com/screens/ec3bc76f-7f80-4bde-8a23-2f108149f0e0) — the share in the test beside about how many people that is
- **Pick:** Option 1. Built as: [`designs/34-ab-subjects/option-1.tsx`](../../designs/34-ab-subjects/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - Two subjects at most. Between 10% and 50% of the followers a send reaches are in the test, half
    on each, 20% to start with; the winner is chosen 2, 4 (to start with) or 8 hours, or a day,
    after the test's copies are out.
  - Who gets which subject is drawn at random for each send, never from what someone opened. The
    test compares totals, and a total under ten is hidden.
  - The subject opened more goes to the rest by itself. When the gap is one that chance would make
    more than one time in twenty, it's too close to call and A goes.
  - At least 100 people on each subject, so 400 followers for a test. Under that the panel says so
    instead of offering one.
  - Send A now and Send B now end it early, from the report.
  - Added in the build: ending early asks once more, since delivered copies can't be taken back; a
    paused test waits, and chooses on Resume if its time ran out; a send held for review shows
    admins both subjects; the lists and the editor say Testing while it runs.

### 35 — Recurring campaigns

- **Date:** 2026-12-24
- **Issue:** #79, the third of its three parts. Each option shows Alder & Oak sending on a rhythm: setting it up, what goes out next, and what happens when there is nothing new to send. Controls at the bottom right switch between the screens. In every option the audience is counted again each time, so anyone who unfollowed is left out; pausing stops everything still to come; the limit on how many a brand sends in a day still holds; and a brand not yet verified has each send reviewed. All numbers are made up, and today is always October 12, 2026.
- **Options:**
  1. [`designs/35-recurring-campaigns/option-1.tsx`](../../designs/35-recurring-campaigns/option-1.tsx) — One promotion on repeat: repeating is a choice in the Publish panel, and the promotion goes out again on every date as last saved. The least to learn and to run, and right for something kept up to date. A date with nothing changed since the last one is skipped, so nobody gets the same thing twice, but the brand has to remember to edit.
     - Mobbin: [Midday](https://mobbin.com/screens/1e57a708-b16d-47f0-9810-b07dc9e34905) — the coming dates listed right under the settings, and how it ends
     - Mobbin: [HoneyBook](https://mobbin.com/screens/02b94ed9-700f-46e9-99cb-1ef82a1f32cd) — one time or recurring as one choice in the side panel, its settings opening below
     - Mobbin: [PayPal](https://mobbin.com/screens/c21ea516-8c07-4850-b23b-11d911076096) — only a start, how often, and never or after a number of times
  2. [`designs/35-recurring-campaigns/option-2.tsx`](../../designs/35-recurring-campaigns/option-2.tsx) — A series you approve: a named series makes a new draft from the last issue some days before each date, and it goes out only once the brand approves it. Every issue is new and somebody has read it, but someone has to come back each time; without a yes nothing is sent and the draft waits for the next date.
     - Mobbin: [Xero](https://mobbin.com/screens/a9fd4294-4ac4-4d6f-94b6-cd3fd90634e1) — each round is saved as a draft first, and approving is what lets it go
     - Mobbin: [Revolut Business](https://mobbin.com/screens/aa49498c-0d6f-4be5-96f3-60bba18a04df) — a list of series, each with how often and the next date, and one open beside it
     - Mobbin: [Contra](https://mobbin.com/screens/765d853d-ab8a-4015-ae35-c90bb9fb8906) — the schedule repeated back in plain words before it starts
  3. [`designs/35-recurring-campaigns/option-3.tsx`](../../designs/35-recurring-campaigns/option-3.tsx) — Regular times and a line-up: the brand picks its regular times and lines up finished promotions; each time takes the next one, on a calendar that shows the gaps. A month can be prepared in one afternoon and an empty time sends nothing, but it is the most to learn and to build, and a promotion tied to a date can slip when the order changes.
     - Mobbin: [Buffer](https://mobbin.com/screens/c1d2277e-00b7-4acc-aac0-19a548da5754) — days switched on and off with a time each, and the queue filling the next ones
     - Mobbin: [Typefully](https://mobbin.com/screens/727da80d-c6e8-4a90-be51-659268a29937) — empty times drawn on the calendar as faint outlines among the filled ones
     - Mobbin: [Hootsuite](https://mobbin.com/screens/8f8a2fdb-0356-4437-9847-50d5e121f771) — a week read across, each send a small card under its day
- **Pick:** Option 2. Built as: [`designs/35-recurring-campaigns/option-2.tsx`](../../designs/35-recurring-campaigns/option-2.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **Series:** a new Series page in the studio. Each has a name only the team sees, a rhythm (every week, 2 weeks or month), a first date and time, and a draft made 1, 3 or 5 days before. Up to ten per brand. A monthly one on the 31st uses the last day of a shorter month, and times hold when the clocks change.
  - **Approving:** an issue is an ordinary promotion, approved from the editor's Publish panel for its own date and no other, so it has the same checks, topics, subject test, review and report. It counts toward the limit on sends in a day.
  - **Without a yes:** nothing is sent, and the same draft waits for the next date. Added in the build: the page says which date went by.
  - **Changing an approved issue:** any change to its content takes the approval back at once. Saving it unchanged doesn't.
  - **Pausing:** stops drafts, and takes back whatever was approved or in review. Resuming goes on from the first date still ahead, with the draft there was, to be approved again.
  - **The subject:** added in the build, it starts empty, because the draft is named after the series and followers shouldn't see that name.
  - **The first issue:** added in the build, it starts blank or from one of the brand's templates. Later ones are copied from the issue before.
  - **Being told:** one email when a draft is ready, to whoever made the series, or the owner once they have left the team.
  - **Removing:** added in the build, it asks first. Issues already sent, and the unsent draft, stay in Promotions. The rhythm can't be edited: remove the series and make another.

### 36 — Plans, limits and billing

- **Date:** 2026-12-24
- **Issue:** #78. Each option shows Alder & Oak’s Plan page in the studio, and what happens when a limit is met while publishing. Controls at the bottom right switch between the screens. **Every price and limit is a placeholder**, and no payment service is connected. In every option people can always follow a brand, whatever it pays; one send is one promotion to its followers, and test sends don’t count; sends start again on the 1st; a waiting invite holds its seat; at a limit the promotion is kept and nothing is charged without a yes; only the owner changes the plan, and the rest of the team sees what is used; cards and invoices stay with the payment service. Today is always October 12, 2026.
- **Options:**
  1. [`designs/36-plans/option-1.tsx`](../../designs/36-plans/option-1.tsx) — Three plans side by side: three fixed plans, each with its own followers, sends and seats, under what the brand has used so far. The bill is the same every month and the plans are easy to compare, but a brand that runs out of one thing has to buy more of all three.
     - Mobbin: [Jasper](https://mobbin.com/screens/bfd8e944-973b-4452-8552-7ffe9dfffc82) — what is used of each limit first, and the plans right below on the same page
     - Mobbin: [Kajabi](https://mobbin.com/screens/328744fa-7f77-4991-a1bb-ac62d6ce1bfd) — a bar for every limit, with what remains in words and the full ones in red
     - Mobbin: [Proton](https://mobbin.com/screens/a2e721e7-315b-4555-bfb8-229ab8be1b01) — at a limit, the way to go on without paying is offered beside the upgrade
  2. [`designs/36-plans/option-2.tsx`](../../designs/36-plans/option-2.tsx) — One price that follows your followers: one plan whose price depends only on how many people follow the brand, rising by itself up to a most the owner sets. Sends and seats are the same for everyone. Nothing to compare, and nobody is stopped for growing, but the bill can change and a brand that rarely writes pays the same as one that writes daily.
     - Mobbin: [ManyChat](https://mobbin.com/screens/904d49ff-b2b2-4e0d-8a64-d3097cf6b59e) — a price set by the size of the audience, and the owner’s own limit on how far it goes
     - Mobbin: [Seline](https://mobbin.com/screens/63d576de-38cd-4246-9971-a73d8cb57d71) — one plan with a slider, the size and the price in large type above it
     - Mobbin: [Amplitude](https://mobbin.com/screens/ddb6e909-526f-418f-b998-21e2a3dd97f8) — what you have now said right under the slider, so the choice has a reference
  3. [`designs/36-plans/option-3.tsx`](../../designs/36-plans/option-3.tsx) — Free to start, add what you need: every brand has the same free allowance and buys more followers, sends or seats separately. A brand pays only for what it runs out of, and can add it at that moment, even for one month, but there are three things to watch and the bill is the hardest to guess before starting.
     - Mobbin: [MagicPath](https://mobbin.com/screens/e8e3bf36-4fc4-4cf4-8417-4c37177470ad) — minus and plus beside each extra, what one step holds and costs, and the sum below
     - Mobbin: [Tailscale](https://mobbin.com/screens/79594632-a8ef-4309-a9ce-e779c6c38ea5) — the total a month and when it next renews side by side, beside the quantities
     - Mobbin: [Vimeo](https://mobbin.com/screens/32dff193-47e3-4f84-a606-f5e4455d443d) — adding more in a small dialog where it ran out, with today’s amount apart from later’s
- **Pick:** Option 1. Built as: [`designs/36-plans/option-1.tsx`](../../designs/36-plans/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-24.
- **What this settles:**
  - **Three plans:** Starter, Studio and Brand, each with its own followers, sends a month and team seats. The numbers are still placeholders, in `convex/lib/plans.ts`. A brand that never chose one is on Starter.
  - **Off for now:** everything is behind the `plans` flag. While it's off nothing is limited and the studio has no Plan page.
  - **Sends:** counted by calendar month, in UTC. A scheduled one counts in the month it goes out, and gives its place back when it's cancelled or refused before anyone got it. Moving one within its month is always allowed.
  - **Followers:** nobody is stopped from following. With more than the plan covers, the next send is refused; what was already scheduled still goes out.
  - **Seats:** members, and invites still waiting. An expired invite gives its seat back.
  - **At a limit:** the Publish panel says so at the start, and the dialog comes at the end, with everything chosen kept. Waiting schedules it for 9:00 in the morning on the 1st. A series' issue can't wait, since it goes out only on its date.
  - **Moving down:** starts on the 1st and can be called off until then. Invites and sends for after that are held to the smaller plan at once. A plan too small for what the brand has says why, from an icon beside its name.
  - **Moving up:** shown, but not possible until a payment service is connected; until then an operator sets a plan from the command line. The amount for the rest of the month, cards and invoices wait for that too.
  - **Being told:** the owner is emailed once when four fifths of a limit is used, for sends once a month.

### 37 — Updating a published promotion

- **Date:** 2026-12-25
- **Issue:** none of its own; it extends the Publish panel (#23). Asked for by the owner while testing. Each option shows the editor, the Promotions page, the reader, and a brand that isn’t verified. Controls at the bottom right switch between them. In every option an update changes only the most recent send; nobody is notified, read stays read, and it doesn’t count as a send; the subject and preheader stay as sent; the publishing checks run again; a brand that isn’t verified waits for review; every version is kept; and readers see that it was updated, and when. Today is always October 12, 2026.
- **Options:**
  1. [`designs/37-update-published/option-1.tsx`](../../designs/37-update-published/option-1.tsx) — Choose in the Publish panel: the Publish panel asks one question once a sent promotion has been changed: update the copy people have, or send a new one. Each choice says what followers will notice, so it is the hardest to get wrong, but it takes one more click.
     - Mobbin: [Kajabi](https://mobbin.com/screens/5a66e666-c332-4373-9e2d-47095450d82a) — publishing the page and emailing people shown as two separate things in one panel
     - Mobbin: [Patreon](https://mobbin.com/screens/d6421ccb-7327-464b-b4ec-3d9d7e11d2ad) — whether people are notified is its own choice, with a line on what it does
     - Mobbin: [Quartz](https://mobbin.com/screens/d7627781-a783-4ce6-bd9e-f13eceec14c6) — the reader’s “Updated” date as quiet text in the line under the title
  2. [`designs/37-update-published/option-2.tsx`](../../designs/37-update-published/option-2.tsx) — One Update button: after sending, Publish becomes Update, in the editor and on the Promotions page, and one press does it. Sending again is in the menu beside it. It is the quickest, but nothing asks first, so an unfinished change can go live by accident.
     - Mobbin: [Webflow](https://mobbin.com/screens/ae2d9c22-341d-43cb-858c-b2e4eb994ab1) — Publish with an arrow beside it, and when it last went live shown right there
     - Mobbin: [Craft](https://mobbin.com/screens/2c228896-7447-4b0b-ab65-4422d47febbd) — the button itself says it is live, and a short message confirms the update
     - Mobbin: [Superhuman Docs](https://mobbin.com/screens/bfed088b-0f64-4644-8546-ed91586e5326) — the reader’s note as its own line above the text, with who changed it and when
  3. [`designs/37-update-published/option-3.tsx`](../../designs/37-update-published/option-3.tsx) — Compare, then update: what followers have and the new version side by side, with an optional line telling readers what changed, and a list of every version to go back to. It is the safest and most open, but the most work for a typo and the largest to build.
     - Mobbin: [Semrush](https://mobbin.com/screens/ed82aafc-c4dc-442d-87fc-359f7347f940) — the original and the new version side by side, with one button to go on with the new
     - Mobbin: [Framer](https://mobbin.com/screens/6074cf77-b523-4ee5-8046-c7f108612cf6) — every version in a list with who made it and when, and a mark on the live one
     - Mobbin: [Fibery](https://mobbin.com/screens/714aa790-1b39-4ef7-ab48-9402ebeb7aea) — putting an older version back from the same list
- **Pick:** Option 1. Built as: [`designs/37-update-published/option-1.tsx`](../../designs/37-update-published/option-1.tsx)
- **Reason:** Owner's choice on 2026-12-25.
- **What this settles:**
  - **One question:** once a sent promotion has been changed, the Publish panel asks whether to update the copy people have or send it again. Sending again goes on to the usual steps. This replaces Publish changes (08).
  - **An update is not a send:** nobody is notified, read stays read, and it uses none of the plan's sends or the limit on publishing in a day. It has a limit of its own, 60 an hour per brand.
  - **What changes:** the most recent send only, for everyone who got it. Older copies stay as they were. The subject and preheader stay as sent.
  - **The checks:** the same ones run again, on the server. A brand that isn't verified has its update held in the moderation queue; followers keep the version they have until it's approved, and the brand can take it back.
  - **Every version is kept.** A send remembers the version it went out as, and separately the one its followers see now.
  - **Readers** see "Updated" and the date beside the date it arrived. An offline copy is the version last opened online.
  - **Promotions page:** a published promotion's button is Edit; Preview is in its menu. The row says when it has changes followers don't have.

### 38 — Moderators

- **Date:** 2026-12-25
- **Issue:** none of its own; it extends moderation (#64) and teams. Asked for by the owner while testing. Each option shows a Brand Moderator, someone with both roles, the Team page and the Users page. Controls at the bottom right switch between them. The Team page is the same in all three: it adds Moderator to the role menu settled in 21. In every option a brand sees the reason, how many and the day, never who reported it or their note; a case goes to Unicorn Email after 3 days, or when 3 more readers report it after it was closed. Today is always October 12, 2026.
- **Options:**
  1. [`designs/38-moderators/option-1.tsx`](../../designs/38-moderators/option-1.tsx) — Works like your inbox: reports sit in a list on the left and the chosen one opens beside it with its history and an answer box, as in the Inbox. It shows what’s waiting and the details together, and works for one report or thirty, but the promotion itself is a click away.
     - Mobbin: [Gorgias](https://mobbin.com/screens/3dc49cfa-55d8-4bc7-9d95-b19b93451711) — a narrow list beside the open ticket, whose history says when it was closed and reopened
     - Mobbin: [Plain](https://mobbin.com/screens/e033237e-d023-4678-9e56-be551b39dc08) — each row says what it is, how it stands and how old it is, without opening it
     - Mobbin: [Aboard](https://mobbin.com/screens/869bdacb-44bf-40a7-9437-3fc11985bf50) — a report from someone who isn't named, with its answer box right under it
  2. [`designs/38-moderators/option-2.tsx`](../../designs/38-moderators/option-2.tsx) — One at a time: today’s Moderation page, for brands too: the reported promotion fills the page, the answer sits beside it, and settling one moves on to the next. It is the quickest through a pile and the least change, but it never shows everything at once or what was closed before.
     - Mobbin: [Reddit](https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4) — the reason readers gave shown on the reported thing itself, with the decisions under it
     - Mobbin: [Pinterest](https://mobbin.com/screens/9b93318e-7497-4ada-bf8d-05e876d34b32) — what it's about stays in view while you deal with what people said
     - Mobbin: [Buffer](https://mobbin.com/screens/af871c1d-00d1-4c74-a4a4-87ae2e9455c8) — what's wrong as a band across the top of the post itself, with the way to fix it
  3. [`designs/38-moderators/option-3.tsx`](../../designs/38-moderators/option-3.tsx) — A table by deadline: every report as a row, the one that runs out soonest first, with tabs for open, closed and with Unicorn Email; a row opens in a sheet. It is the best overview of what the team did, but the most to take in for a brand with one report.
     - Mobbin: [Slite](https://mobbin.com/screens/0770c989-07b5-49e9-9e8d-a5fd038dc496) — reported and solved as tabs over one table, and a second switch for whose they are
     - Mobbin: [Circle](https://mobbin.com/screens/d695963e-5465-44f1-8a86-171fd1f7c121) — a Moderation page with its counts on the tabs and the number of reports as a column
     - Mobbin: [Linear](https://mobbin.com/screens/212fda35-366e-4dc0-a1d1-3b679659d6ab) — calm one-line rows with the due date at the end, and the details beside the list
- **Pick:** Option 1, with All, Open and Closed tabs over the list and a search on Users. Built as: [`designs/38-moderators/chosen.tsx`](../../designs/38-moderators/chosen.tsx)
- **Reason:** Owner's choice on 2026-12-25.
- **What this settles:**
  - **One page, one icon:** Moderator, at `/moderation`, replaces the admin's Moderation. Only someone who answers for a brand and for Unicorn Email gets the tabs between Your brand and All brands.
  - **The tabs start on Open.** Closed holds what the brand answered and what went to Unicorn Email, and a badge says which. For all brands it holds what has been decided. A case stays open beside the list once it's closed, so its answer can be read back.
  - **Closing needs an answer.** The team and Unicorn Email can read it; readers can't.
  - **The promotion is a click away,** in a dialog, for both brands and Unicorn Email. This replaces one item at a time with the promotion beside it (15).
  - **Users keeps its search** by name or email (17), and gets one switch, Site Moderator.

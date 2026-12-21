# Backlog

Open work, roughly in priority order. **Phase 1** is making Content (with Media), the Log Viewer and Search feel native on a phone. **Phase 2**, Settings and the other sections, waits until phase 1 is done. Each item is written to be turned into a GitHub issue. The known gaps in `FEATURES.md` are the user-facing side of several of these.

## 0. Phase 1 polish: Content, Media, Log Viewer, Search

- **Done:** block list … inside the card; editor headers (full-width 44px name, 44px …, views as a segmented control); 44px text boxes; the tab bar's spacing and current-tab pill.
- **Seen, not yet done:**
  - a document's Info view: History's Publish tags run off the right edge, and its rows are tall;
  - a document's property group tabs (Content, Hero, SEO...) are still core's underlined tabs under the segmented control;
  - the Media section's root has a back bar to the navigator, and folder cards show … and + on every card;
  - the Log Viewer overview's chart is large, and its date fields use the browser's date input;
  - the footer's Save and preview is a plain text button beside two filled ones.

## 1. A publish that adds a redirect can hang on SQLite (core, 17 and 19)

- **What happens:** in CI on Umbraco 17, "renames and publishes a page" sometimes hangs (`a9078b0`, `eaa431c`): the server publishes the page and never answers. The retry hangs too.
- **What the captured state shows (`eaa431c`, job artifact `e2e-umbraco-17`):**
  - The publish request's thread is in core's `RedirectTrackingHandler`, run while the publish's scope closes, after its transaction has committed. Renaming the page changed its URL, so core inserts a redirect for the old one (`RedirectUrlService.Register`). That insert is in SQLite's busy wait (`SqliteDataReader.NextResult` → `Thread.Sleep`): another connection holds the write lock.
  - A minute later it's still there. No other thread is in SQLite or NPoco, and no pending async call is inside a scope, so the lock is held by a connection that isn't doing anything.
  - The publish holds core 17's `ContentWriteGate` (a semaphore that admits one content save or publish at a time) throughout, so the retry's publish waits on the gate, and every later save or publish would too.
- **Not found:** which connection holds the lock. Fresh local installs, renaming and publishing every 2 seconds, never hung.
- **Also on 19:** locally on 19, the rename test's publish waited 30 seconds in the same redirect insert, then core logged `SQLite Error 5: 'database is locked'` from `RedirectTracker.CreateRedirects`.
- **Done:** all three test sites set `Umbraco:CMS:WebRouting:DisableRedirectUrlTracking`, so a rename adds no redirect and the test doesn't take that path. The tests still capture the server's state if a write hangs (`answered` in `specs/helpers.ts`).
- **Next:** report it to Umbraco with the stacks: a SQLite site on 17.9 or 19.0 can stop publishing after a rename. If it's fixed upstream, turn redirect tracking back on in the test sites.

## 2. Try it on real phones

Everything has been checked in Chromium's phone emulation only. The owner will test with a laptop, or in a codespace (see item 3). Check:

- **Safari on iPhone:**
  - `dvh`;
  - safe-area insets;
  - the popover menus;
  - the on-screen keyboard with the tab bar hidden while typing;
  - drag to sort, where Micro has no buttons;
  - adding to the home screen.
- **Chrome on Android:** the same list.
- **Whether hiding the tab bar while typing is right:** the tab bar is hidden while a tapped text field has focus. With a real keyboard it may still be in the way, or not needed.

## 3. Codespace is untested

- **Setup:** `.devcontainer/` should build and start the 19 test site on port 5050 in a GitHub codespace. The owner's first try didn't show the site. `start.sh` was then changed to build first and keep running (`setsid`), which was not retried.
- **To check:**
  - that the .NET 11 SDK installs through the `dotnet:2` feature with `"version": "11.0"`;
  - that `/tmp/umbraco.log` shows `Now listening`;
  - that sign-in works through port forwarding. It was simulated locally with forwarded headers and worked.

## 4. Block grid areas

- **Today:** block lists, block grids, single blocks and blocks in rich text show a ⋯ menu instead of their action row (`blocks/`). Lists and grids have up/down buttons in sort mode; a grid's blocks move within their own area.
- **Gap:** moving a grid block into or out of an area, and resizing it (column and row span), still drag. Nested blocks inside areas haven't been looked at on a phone.
- **Test content:** the test sites seed a "Blocks" page (`src/TestSiteContent`). Add a grid block type with areas to it to work on this.

## 5. Other drag-to-sort lists

- **Done:** the document type designer reorders tabs, groups and properties by core's sort order numbers in Reorder mode, and its tabs and group headers fit a phone (`styles/core-patches.ts`, `specs/phone.designer.spec.ts`).
- **Gap:** other `UmbSorterController` lists sort only by dragging. They're mostly in Settings, so they wait until Content, the Log Viewer and Search are polished.
- **Find out:** whether HTML5 drag and drop works with a finger on iOS and Android (item 2).
- **If it doesn't:** add move buttons in their sort modes, as for block lists and Sort children.

## 6. Smaller rough edges

- **Settings and the More tab:** on Settings, the More tab shows as active, because Settings isn't pinned to the tab bar. It's arguably correct; consider showing the current section's name.
- **Name field focus ring:** a document's name field focuses itself when it opens, so its focus ring shows on phones. The keyboard doesn't open.
- **Typing in other editors:** tapping a rich text editor's text hides the tab bar, and tapping a block's ⋯ in it doesn't (tested). The code editor hasn't been checked against the "only a tapped field counts" rule in `shell/typing.ts`.
- **Long footers:** they still wrap at 360px with Close, or with long labels (known gaps in `FEATURES.md`).
- **Other packages' tables:** tables built with `uui-table` rather than `umb-table` aren't cards.

## 7. Release

- **Version and metadata:**
  - choose a first version (a 0.x preview);
  - fill in NuGet metadata (description, tags `umbraco umbraco-marketplace`, icon, readme, repository URL);
  - add `umbraco-marketplace.json`.
- **Publishing:** add a workflow that publishes to NuGet on a tag. It needs a NuGet API key as a repository secret.
- **Supported range:** decide the supported Umbraco range. It's currently `[17.0.0, 20.0.0)` across the two target frameworks, and only 17.9, 18.4 and 19.0 are tested.

## Background

- **Early pages:** private pages on claude.ai assessed the idea, compared a mobile app with a package, and laid out the plan. Only the owner may be able to open them.
  - claude.ai/artifact/QKN21svewxgyPb6SYRqWnd
  - claude.ai/artifact/YH7sJQt6bdUkNgg3AW68Vo
  - the design canvas, artifact slug `fd4b6e4d-79bb-40b6-8146-83b1967595ba`
- **Why a package, not an app:** a package was chosen over a native app, so Micro reuses core's editors and their extensions.

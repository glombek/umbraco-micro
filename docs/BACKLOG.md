# Backlog

Open work, roughly in priority order. Each item is written to be turned into a GitHub issue. The known gaps in `README.md` are the user-facing side of several of these.

## 1. CI fails on Umbraco 17 (and maybe 18)

- **Symptom:** the CI run for commit `a9078b0` failed in the Umbraco 17 job. The failing test wasn't identified; read the job's log and its `e2e-umbraco-17` artifact (screenshots and `site.log`). The 18 job's result for that commit isn't known.
- **Background:**
  - **Earlier failure, now fixed:** an earlier run (`efbbd71`) failed only "Umbraco 17 and 18 Examine search results are cards". On a fresh install the External index lacks the starter kit's pages. Since `a9078b0` the test rebuilds the index when a search finds nothing, and allows the rebuild 45 seconds.
  - **Another fixed failure:** commit `521252d`'s block ⋯ menu test expected "Transfer to Library", which only exists on 19. Fixed in `ae36935`.
  - **Local results:** on a fresh local 17 install the whole suite passed at `a9078b0` (34 passed, 1 skipped).
- **Likely causes, in order:**
  - **Timing:** the CI runner is slower than local. The index rebuild may need longer than 45 seconds, or a test may hit a timeout right after install.
  - **Other fresh-install differences.**
- **Fix:** fix the cause rather than adding retries. If it's the index, consider waiting for the rebuild to finish (the dashboard shows the document count) instead of polling the search.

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

## 4. Block grids, single blocks and blocks in rich text

- **Today:** block lists show a ⋯ menu instead of their action row, and up/down buttons in sort mode (`blocks/`).
- **Gap:** `umb-block-grid-entry`, `umb-block-single-entry` and `umb-rte-block` still show their action rows, and sort only by dragging.
- **How:** give them the same treatment. Build the menu from the rendered `umb-block-action`s, never a fixed list, because packages add and remove block actions. Block grid sorting has areas and columns, so moving up and down needs thought.

## 5. Document type designer and other drag-to-sort lists

- **Gap:** properties and groups in the document type designer, and other `UmbSorterController` lists, sort only by dragging.
- **Find out:** whether HTML5 drag and drop works with a finger on iOS and Android (item 2).
- **If it doesn't:** add move buttons in their sort modes, as for block lists and Sort children.

## 6. Smaller rough edges

- **Settings and the More tab:** on Settings, the More tab shows as active, because Settings isn't pinned to the tab bar. It's arguably correct; consider showing the current section's name.
- **Name field focus ring:** a document's name field focuses itself when it opens, so its focus ring shows on phones. The keyboard doesn't open.
- **Typing in other editors:** typing in a rich text editor and the code editor hasn't been checked against the "only a tapped field counts" rule in `shell/typing.ts`.
- **Long footers:** they still wrap at 360px with Close, or with long labels (README known gaps).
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

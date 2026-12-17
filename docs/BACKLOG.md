# Backlog

Open work, roughly in priority order. Each item is written to be turned into a GitHub issue. The known gaps in `README.md` are the user-facing side of several of these.

## 1. Umbraco 17 once hung on a publish in CI

- **What happened:** in the CI run for `a9078b0`, the Umbraco 17 job failed "renames and publishes a page" twice (first try and retry), with test timeouts. The other 33 tests passed, and the 18 and 19 jobs passed. The next run (`249c2ca`) passed on all three.
  - **The trace:** the browser sent `PUT .../update-and-publish` and never got an answer.
  - **The site log:** the server logged "Document Features (phone test) ... has been published" 3 seconds after the request, so the work was done and the response never came. On the retry a minute later, the publish request was sent and the server never logged a publish at all. Reads went on working throughout. Later tests that write (Sort children) passed, after the browser contexts holding the hung requests had closed.
  - **Around the same time:** the Examine test had started an ExternalIndex rebuild about a minute earlier. Umbraco 17 registers its distributed background jobs (scheduled publishing and others) a minute after start, which in CI was 19:07:08, against a publish at 19:08:02.
- **Not reproduced locally:** fresh 17 installs, publishing every 2 seconds for 2 minutes across the background jobs' start, with an index rebuild just before, and with the site pinned to one CPU. No hang.
- **Not Micro:** Micro has no server code. The request that hung is core's.
- **A lead:** after a save, core 17 sends server events to connected backoffice clients over SignalR (`ServerEventSender`, `ServerEventRouter`, and for documents `ServerEventAccessService`, which looks up each connected user). That runs within the request. Each test opens and drops a browser context with its own SignalR connection.
- **Done so far:**
  - Tests that save, publish or sort (`answered` in `specs/helpers.ts`) fail after 20 seconds without an answer, and attach `server-stacks.txt` (`dotnet-stack`) and `server-async.txt` (`dotnet-dump` `dumpasync`, which shows awaits that hold no thread). CI installs both tools and sets `MICRO_SITE_PID`.
  - The Examine test waits for its rebuild to finish, rather than polling the search for 45 seconds, so the rebuild no longer runs into the next tests.
  - CI waits for `server/status` to report `Run`. `/umbraco` answers 200 with a maintenance page during the first start's upgrade, and a test run started then fails to log in.
- **Next:** if it happens again, read `server-async.txt` in the job's artifact for the publish request's await chain. If it's core, report it to Umbraco with that chain.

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

## 5. Document type designer and other drag-to-sort lists

- **Gap:** properties and groups in the document type designer, and other `UmbSorterController` lists, sort only by dragging.
- **Find out:** whether HTML5 drag and drop works with a finger on iOS and Android (item 2).
- **If it doesn't:** add move buttons in their sort modes, as for block lists and Sort children.

## 6. Smaller rough edges

- **Settings and the More tab:** on Settings, the More tab shows as active, because Settings isn't pinned to the tab bar. It's arguably correct; consider showing the current section's name.
- **Name field focus ring:** a document's name field focuses itself when it opens, so its focus ring shows on phones. The keyboard doesn't open.
- **Typing in other editors:** tapping a rich text editor's text hides the tab bar, and tapping a block's ⋯ in it doesn't (tested). The code editor hasn't been checked against the "only a tapped field counts" rule in `shell/typing.ts`.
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

# Umbraco Micro (µ)

**Umbraco.Community.Micro** is a phone-sized backoffice for Umbraco. On screens narrower than 800px, or shorter than 500px (a phone held sideways), it replaces the backoffice's navigation (the header, section sidebars and trees) with a phone layout, and keeps Umbraco's own editors. On wider screens the backoffice is unchanged.

Status: **barebones, for Umbraco 17, 18 and 19.** It works end to end, with rough edges. See [Known gaps](#known-gaps).

| Navigator | Drill-down | More | Editor |
|---|---|---|---|
| ![Settings navigator](docs/screenshots/1-navigator.png) | ![Document Types › Pages](docs/screenshots/7-drill.png) | ![More sheet](docs/screenshots/2-more.png) | ![Content editor](docs/screenshots/3-editor.png) |

| Stacked modals | Log search | Search indexes | Media |
|---|---|---|---|
| ![Stacked modals](docs/screenshots/4-modals.png) | ![Log Viewer search](docs/screenshots/5-logs.png) | ![Search indexes](docs/screenshots/6-indexes.png) | ![Media grid](docs/screenshots/8-media.png) |

## What it does on a phone

- **Bottom tab bar instead of the header.** The first three sections get tabs, icon over label, with a pill behind the current one's icon. **More** (…) opens a sheet with every section you can access, plus the header apps (search, help, your user menu). Pin up to four sections from the sheet to choose your own tabs; pins are kept in the browser. As in the header, switching back to a section returns you to where you were in it.
- **Back says where it goes.** In an editor, the back button names the drill-down level you came from, or the section.
- **Navigator, then editor.** A section opens on its menus and trees, full width. Opening an item shows Umbraco's own editor, also full width, with a back bar. Back returns to the navigator without closing the editor, and a rail on the right edge takes you back to it. The **Dashboards** row opens the section's dashboards.
- **Trees drill down.** Tree rows are 48px tall, with the expand chevron as its own 48px target on the right. Tapping the chevron opens the item's children as a screen of their own, with an up button, instead of nesting them a level deeper in a narrow tree. Each row keeps its actions (… and +) and core's signs for pending changes, scheduled publishing and restricted access, and the item you have open is highlighted. Going up a level marks the row you came through. The level you were on is kept while you edit, so back returns to it. Lists reload after create, delete, move or sort, and load 50 at a time. A document with a collection (a blog, say) opens on its Collection view instead, which can filter, as core's tree does.
- **Sideways too.** A phone held sideways is wider than 800px but under 500px tall, so it gets the phone layout too, with an icon-only tab bar and shorter headers.
- **Add to Home Screen.** The backoffice has a web app manifest, µ icons and a theme colour, so it can be added to a phone's home screen and opens without the browser's address bar.
- **Modals stack from the right, as on desktop.** Sidebar modals (block editors, pickers, editors opened from other editors) keep the desktop pattern of each new one coming in from the right. On a phone, each layer underneath stays visible as a 10px strip on the left, so you can still tell how deep you are.
- **Editors fit.** The name field takes the header's width, with the … (44px) beside it. The views (Content, Info, and any a package adds) are a segmented control on a row of their own below, labelled, with the selected one raised; views that don't fit go behind the control's own …. Text boxes are 44px tall. Header and content padding are tighter, properties have half the space between them, footer buttons have less padding, and they wrap instead of running off screen.
- **Menus are sheets.** The … action menus, and other menus built on core's dropdown, open as a sheet along the bottom of the screen, above the tab bar, with a dimmed backdrop. Long menus scroll.
- **Dialogs fit.** The publish, unpublish, schedule, publish with descendants and references dialogs drop their 460–600px minimum widths and keep a margin from the screen's edges, and the schedule dialog's dates stack. Dialog padding is smaller and the buttons wrap.
- **No hover needed.** Phones can't hover, so on touch screens the actions that core shows on hover are always visible. That covers the … and + on tree rows, Remove on picked items and media, a property's … menu, actions on content cards and in the document type designer, and copy, settings and delete on blocks. On phones, a block's actions are behind one … button that opens them as a menu along the bottom of the screen: inside the card at its right end in a block list, and in the block's top right corner in a block grid, a single block or a rich text editor. The menu lists whatever block actions are registered, so actions other packages add appear in it too. Edit is left out, as tapping the block does the same. In the sort mode of a block list or a block grid, each row has up and down buttons instead; a grid's blocks move within their own area. Names on block and picked-item cards take up to two lines.
- **Info views fit.** The Info views of documents, media, elements, blueprints and data types, and the user, user group and relation type editors, are one column instead of content plus a 350px column.
- **Tables become cards.** Core's tables (languages, user groups, extensions, index search results, list views in table mode...) show one card per row, with each value under its column name, leaving out columns with no value. Redirect URL management shows a card per redirect.
- **Global search fits.** Its search types (Documents, Media, ...) are one row that scrolls sideways, so the results start near the top.
- **User group header fits.** A smaller icon button, and name fields that shrink so the … menu stays on screen.
- **Code editors fit.** Templates, partial views, scripts and stylesheets run edge to edge, the template toolbar wraps, and the code editor hides its minimap on phones.
- **Rollback fits.** The rollback dialog lists versions above the one you picked, and shows its values as a list, each under its alias, instead of a two-column table beside the versions.
- **Document type designer fits.** Its tabs take a row of their own above Compositions and Reorder, and a group's name no longer pushes its sort order number (or delete) onto a line of its own. In Reorder mode, tabs, groups and properties can be reordered by typing core's sort order numbers instead of dragging.
- **Lists fit.** Content list views show one card per row, and media grids and the media picker two thumbnails per row. Collection toolbars stay on one row and scroll sideways when their filters don't fit, as on the Users screen.
- **Log Viewer and Search, in their usual places** under Settings › Advanced:
  - Log Viewer › Overview is a single column with the error and level counts first.
  - Log Viewer › Search is a phone list instead of the table. It has a search box, level chips, newest or oldest first, and paging, and you can tap an entry to see its exception and properties. It uses core's log viewer context, so the filters are the same ones the desktop table uses.
  - Search lists one card per index, showing its health and document count, with core's Rebuild action. Tapping a card opens core's index page, which is shown as a single column.
  - On Umbraco 17 and 18, Search is core's Examine Management dashboard, which already fits a phone. Micro shows its search results as one card per result.

## Install

```
dotnet add package Umbraco.Community.Micro --prerelease
```

The package is client-only. It adds `App_Plugins/Umbraco.Community.Micro` and needs no configuration or server code. It supports Umbraco 17 and 18 (.NET 10) and 19 (.NET 11); the same client bundle runs on all three.

## How it works

| Piece | Mechanism | Where |
|---|---|---|
| Section layout | Core sections don't name an element, so the backoffice falls back to `<umb-section-default>`. When the bundle loads, Micro re-registers each of those sections with `umb-micro-section`, a subclass of `UmbDefaultSectionElement`. Above 800px it renders `super.render()`; below 800px it renders the navigator and the editor. Sections that bring their own element are left alone. | `shell/adopt-sections.ts`, `shell/micro-section.element.ts` |
| Header | A stylesheet adopted into `<umb-backoffice>`'s shadow root hides `umb-backoffice-header` on narrow screens, and `umb-micro-tab-bar` is slotted into the backoffice in its place. Core also gives `umb-app` `min-width: 920px`, which made phones lay the page out at 920px and zoom out; Micro lifts it below 800px. | `shell/install-shell.ts`, `shell/micro-tab-bar.element.ts` |
| Modals | Micro watches the modal manager. On narrow screens it sets `uui-modal-container`'s `sidebarGap` to 10px, and widens every sidebar's left gap by 10px for each layer underneath it. | `modals/modal-stack.ts` |
| Drill-down | In the navigator, a click listener in the capture phase catches taps on a tree item's `#caret-button` before the tree item sees them. It reads the item from the tree item element and the tree's repository from `UMB_TREE_CONTEXT`, then shows `umb-micro-drill`. That element lists the children with the repository's `requestTreeItemsOf`, links rows with the workspace path patterns, and renders actions with `umb-entity-actions-table-column-view`. | `shell/micro-drill.element.ts`, `shell/micro-section.element.ts` |
| Editor fixes | Narrow-only styles are appended to core elements' Lit `elementStyles`: workspace editor, body layout, footer layout, workspace footer, the split-view workspaces, menu items, dialogs, collection toolbars and card grids, Log Viewer overview, search index details and the sign-in view shown when a session times out. Styles for touch screens use `(hover: none)` instead of the width. | `styles/core-patches.ts` |
| Table cards | Narrow-only styles turn `umb-table`'s rows into grids. The column names come from a `data-label` on each cell, which core doesn't set, so Micro replaces the element's internal `_renderRowCell` with a copy that adds it. | `tables/table-cards.ts` |
| No zoom on focus | Safari on iOS zooms into text fields under 16px. An `appEntryPoint` adds `maximum-scale=1` to the viewport on iOS only (`CSS.supports('-webkit-touch-callout', 'none')`), which stops that zoom but keeps pinch zoom. It's in a second package with `allowPublicAccess`, so the login screen loads it too. | `viewport/viewport.entry.ts`, `wwwroot/App_Plugins/Umbraco.Community.Micro.Login` |
| Home screen app | The entry point adds a manifest link, an Apple touch icon, a theme colour and the Apple web app meta tags to the page's head. The manifest's start URL and scope are `/umbraco/`. | `web-app/install-web-app.ts`, `Client/public/manifest.json` |
| Log Viewer search, Search indexes | A `Umbraco.Community.Micro.Condition.Screen` condition (narrow or wide) re-evaluates on resize. Core's `Umb.WorkspaceView.LogViewer.Search` and `Umb.CollectionView.SearchIndex.Table` get a wide-only condition, and Micro registers its own view under the same workspace or collection, with the same path, as narrow-only. Core's block Edit action (`Umb.BlockAction.EditContent`) gets the wide-only condition too. | `bundle.manifests.ts`, `conditions/`, `log-viewer/`, `search/` |
| Blocks | Micro wraps the `render` of `umb-block-list-entry`, `umb-block-grid-entry`, `umb-block-single-entry` and `umb-rte-block`. Outside sort mode it hides core's action bar (left in the page) and adds a … button whose menu is built, when opened, from the `umb-block-action` buttons the bar actually rendered; each item clicks the original. In a list, the button is laid over the card's right end, and `umb-ref-list-block`'s card fills the row with room kept for it. In the sort mode of a list or grid it adds up and down buttons that reorder through `UMB_BLOCK_LIST_ENTRIES_CONTEXT` or `UMB_BLOCK_GRID_ENTRIES_CONTEXT` (`getLayouts` / `setLayouts`). | `blocks/` |
| Sort children | Micro wraps `umb-table`'s `_renderRowCheckboxCell`: in a sortable table on a phone, the grip becomes up and down buttons that set the table's `items` and fire the same `sorted` event a drag does. | `tables/table-cards.ts` |
| Tab bar while typing | Focus and pointer listeners on the document mark `<umb-backoffice>` and the tab bar with `micro-typing` while a text field that was tapped has focus on a touch screen; CSS hides the bar and gives the main area its height. | `shell/typing.ts` |
| Empty footers | `umb-workspace-footer` gets `micro-empty` when it has no workspace actions and nothing slotted, and is hidden on phones. | `footer/empty-footer.ts` |

Everything Micro changes is wrapped in the narrow media query (under 800px wide or under 500px tall) or the narrow condition, so desktop is core's backoffice. The one exception is showing hover-only actions, which is wrapped in `(hover: none)` instead and so also applies to touch-only tablets at any width.

## Try it from a phone

The repo has a dev container that runs the Umbraco 19 test site in a GitHub codespace, so you can try Micro with nothing but a phone:

1. On GitHub, open the repo, pick the branch, then **Code → Codespaces → Create codespace**.
2. Wait for the build, about five minutes the first time. The site then installs Umbraco and the Clean starter kit on its own.
3. Open the **Ports** tab (or the codespace's URL with port 5050), open port 5050, and add `/umbraco`.
4. Sign in as `admin@example.com` with the password `1234567890`.

The port is private: only you, signed in to GitHub, can open it. Stop the codespace when you're done, as it counts against your Codespaces hours.

## Develop

Requirements: the .NET 11 SDK and Node 22.

```
dotnet run --project src/Umbraco.Community.Micro.TestSite
```

`src/Umbraco.Community.Micro.TestSite18` is the same site on Umbraco 18.4 with Clean 8, and `src/Umbraco.Community.Micro.TestSite17` on Umbraco 17.9 with Clean 7 (the starter kit's versions for those releases). Both target .NET 10 and roll forward to .NET 11 if 10 isn't installed. Umbraco 17 and 18 only sign in over HTTPS, so run them with an HTTPS URL and a development certificate (`dotnet dev-certs https`), for example:

```
dotnet run --project src/Umbraco.Community.Micro.TestSite18 --no-launch-profile --urls https://localhost:5051
dotnet run --project src/Umbraco.Community.Micro.TestSite17 --no-launch-profile --urls https://localhost:5052
```

The test site uses SQLite, installs unattended, and imports the [Clean starter kit](https://github.com/prjseal/Clean) on first run. Log in with `admin@example.com` / `1234567890`; these are local test credentials from `appsettings.Development.json`. To see the phone layout, use your browser's device toolbar at a phone width.

`dotnet build` builds the client (`src/Umbraco.Community.Micro/Client`) with npm whenever its sources change. While working on the client, run `npm run watch` in that folder; the running site picks up the rebuilt files.

### End-to-end tests

With the test site running on `http://localhost:5050`:

```
cd tests/e2e
npm install
npx playwright test
```

Against the Umbraco 18 and 17 sites:

```
MICRO_UMBRACO=18 MICRO_BASE_URL=https://localhost:5051 npx playwright test
MICRO_UMBRACO=17 MICRO_BASE_URL=https://localhost:5052 npx playwright test
```

`MICRO_UMBRACO` picks the version-specific checks: Search is a workspace on 19 and the Examine Management dashboard on 17 and 18. Straight after a fresh install the External index lacks the starter kit's pages; on 17 and 18 the Examine test rebuilds it and waits for the rebuild to finish.

The test sites add a Blocks page to Clean's content, with a block grid, a single block and a rich text editor with blocks (`src/TestSiteContent`), for the block tests.

The suite logs in, then checks the phone layout at 390×844 and that desktop at 1280×800 still has core's layout. On the phone it covers the navigator, back and the rail, the drill-down, More, installability, modal stacking, dialogs fitting, renaming and publishing a page, Log Viewer and Search. Set `MICRO_BASE_URL`, `MICRO_USER` and `MICRO_PASSWORD` to run it elsewhere.

GitHub Actions (`.github/workflows/ci.yml`) packs the package and runs the suite against all three test sites on every push. It waits for each site's runtime to report `Run`, not just for `/umbraco` to answer, which it does with a maintenance page during the first start's upgrade.

Tests that save, publish or sort wait 20 seconds for the server's answer (`answered` in `specs/helpers.ts`). If it doesn't come, the test fails saying so, and, when `MICRO_SITE_PID` names the site's process and `dotnet-stack` and `dotnet-dump` are installed (as in CI), attaches the site's thread stacks (`server-stacks.txt`) and pending async calls (`server-async.txt`) to the test's results. That's how a hang on Umbraco 17 was traced to core's redirect tracking after a rename, which all three test sites turn off (it happened on 19 too).

## Known gaps

This is a few hours' work, so expect rough edges. Open work is in [`docs/BACKLOG.md`](docs/BACKLOG.md).

- **The top level is still core's tree.** The drill-down starts at the first chevron you tap. The section's top level is core's sidebar with taller rows, and opening an item there expands the tree inline to show where you are. Pickers inside modals still expand inline too, with the larger chevron.
- **It depends on core internals.** The header, `umb-app`'s min-width and the editor fixes reach into core's shadow DOM markup, and the log viewer context is found by its token's alias, because the token isn't exported. A minor Umbraco release could break any of these. Every selector is narrow-only, so a break degrades to core's layout rather than to a broken desktop.
- **Long footers still wrap.** A document's Save and preview, Save, and Save and publish fit on one row of a 360px phone. With Close as well (a document opened in a modal), or in a language with longer labels, they take two rows.
- **Other packages' tables aren't cards.** Core's `umb-table` becomes cards, and so do the two core screens that build their own tables (rollback and redirect URLs). Tables that other packages build with `uui-table` still squeeze or scroll sideways.
- **Block grid areas still drag.** A grid's up and down buttons move a block within its own area. Moving a block into or out of an area, and resizing it, still drag.
- **The home screen app is online only.** There is no service worker or offline support, and the manifest assumes the backoffice is at `/umbraco/`. Adding to the home screen from the login page gives a plain bookmark, because Micro loads after login.
- **Pins are per browser.** They're kept in local storage, not on your user, so another phone starts with the default tabs.
- **Some sections have no icon.** The tab bar picks icons for core sections by alias. Sections from other packages get a folder icon.
- **Some sorting still drags.** Sort children has up and down buttons on phones, and the document type designer reorders by sort order numbers, but other sortable lists sort only by dragging, which uses the browser's drag and drop. Chromium's touch emulation can't tell whether that works with a finger.
- **Tested in Chromium only.** Every check runs in Chromium emulating a phone, in light, dark and high contrast themes. Hiding the tab bar while typing is tested by focus, not by a real on-screen keyboard. Nothing has been tried in Safari on a real iPhone, or in Firefox. Micro uses CSS that Safari supports from 16.4 (`dvh`, `env()` insets, the popover backdrop), but touch and safe-area behaviour there is unverified.
- **Tested on the latest 17, 18 and 19 only.** The suite passes on 17.9, 18.4 and 19.0. The package allows any 17, 18 or 19 release, but earlier 17 and 18 releases haven't been tried. Before 19, Search keeps core's Examine Management dashboard, with only its results restyled, rather than Micro's index cards.

## Changes

See [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE)

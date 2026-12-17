# Umbraco Micro (µ)

**Umbraco.Community.Micro** is a phone-sized backoffice for Umbraco. On screens narrower than 800px it replaces the backoffice's navigation (the header, section sidebars and trees) with a phone layout, and keeps Umbraco's own editors. On wider screens the backoffice is unchanged.

Status: **barebones, for Umbraco 19 only.** It works end to end, with rough edges. See [Known gaps](#known-gaps).

| Navigator | More | Editor | Stacked modals | Log search | Search indexes |
|---|---|---|---|---|---|
| ![Settings navigator](docs/screenshots/1-navigator.png) | ![More sheet](docs/screenshots/2-more.png) | ![Content editor](docs/screenshots/3-editor.png) | ![Stacked modals](docs/screenshots/4-modals.png) | ![Log Viewer search](docs/screenshots/5-logs.png) | ![Search indexes](docs/screenshots/6-indexes.png) |

## What it does on a phone

- **Bottom tab bar instead of the header.** The first three sections get tabs. **µ More** opens a sheet with every section you can access, plus the header apps (search, help, your user menu). As in the header, switching back to a section returns you to where you were in it.
- **Navigator, then editor.** A section opens on its menus and trees, full width. Opening an item shows Umbraco's own editor, also full width, with a back bar. Back returns to the navigator without closing the editor, and a rail on the right edge takes you back to it. The **Dashboards** row opens the section's dashboards.
- **Modals stack from the right, as on desktop.** Sidebar modals (block editors, pickers, editors opened from other editors) keep the desktop pattern of each new one coming in from the right. On a phone, each layer underneath stays visible as a 10px strip on the left, so you can still tell how deep you are.
- **Editors fit.** Workspace view tabs show icons only, header and content padding are tighter, and footer buttons wrap instead of running off screen.
- **Log Viewer and Search, in their usual places** under Settings › Advanced:
  - Log Viewer › Overview is a single column with the error and level counts first.
  - Log Viewer › Search is a phone list instead of the table. It has a search box, level chips, newest or oldest first, and paging, and you can tap an entry to see its exception and properties. It uses core's log viewer context, so the filters are the same ones the desktop table uses.
  - Search lists one card per index, showing its health and document count, with core's Rebuild action. Tapping a card opens core's index page, which is shown as a single column.

## Install

```
dotnet add package Umbraco.Community.Micro --prerelease
```

The package is client-only. It adds `App_Plugins/Umbraco.Community.Micro` and needs no configuration or server code.

## How it works

| Piece | Mechanism | Where |
|---|---|---|
| Section layout | Core sections don't name an element, so the backoffice falls back to `<umb-section-default>`. When the bundle loads, Micro re-registers each of those sections with `umb-micro-section`, a subclass of `UmbDefaultSectionElement`. Above 800px it renders `super.render()`; below 800px it renders the navigator and the editor. Sections that bring their own element are left alone. | `shell/adopt-sections.ts`, `shell/micro-section.element.ts` |
| Header | A stylesheet adopted into `<umb-backoffice>`'s shadow root hides `umb-backoffice-header` on narrow screens, and `umb-micro-tab-bar` is slotted into the backoffice in its place. Core also gives `umb-app` `min-width: 920px`, which made phones lay the page out at 920px and zoom out; Micro lifts it below 800px. | `shell/install-shell.ts`, `shell/micro-tab-bar.element.ts` |
| Modals | Micro watches the modal manager. On narrow screens it sets `uui-modal-container`'s `sidebarGap` to 10px, and widens every sidebar's left gap by 10px for each layer underneath it. | `modals/modal-stack.ts` |
| Editor fixes | Narrow-only styles are appended to core elements' Lit `elementStyles`: workspace editor, body layout, footer layout, workspace footer, the split-view workspaces, Log Viewer overview and search index details. | `styles/core-patches.ts` |
| Log Viewer search, Search indexes | A `Umbraco.Community.Micro.Condition.Screen` condition (narrow or wide) re-evaluates on resize. Core's `Umb.WorkspaceView.LogViewer.Search` and `Umb.CollectionView.SearchIndex.Table` get a wide-only condition, and Micro registers its own view under the same workspace or collection, with the same path, as narrow-only. | `bundle.manifests.ts`, `conditions/`, `log-viewer/`, `search/` |

Everything Micro changes is wrapped in the 800px media query, or in the narrow condition, so desktop is core's backoffice.

## Develop

Requirements: the .NET 11 SDK and Node 22.

```
dotnet run --project src/Umbraco.Community.Micro.TestSite
```

The test site uses SQLite, installs unattended, and imports the [Clean starter kit](https://github.com/prjseal/Clean) on first run. Log in with `admin@example.com` / `MicroTest1234!`; these are local test credentials from `appsettings.Development.json`. To see the phone layout, use your browser's device toolbar at a phone width.

`dotnet build` builds the client (`src/Umbraco.Community.Micro/Client`) with npm whenever its sources change. While working on the client, run `npm run watch` in that folder; the running site picks up the rebuilt files.

### End-to-end tests

With the test site running on `http://localhost:5050`:

```
cd tests/e2e
npm install
npx playwright test
```

The suite logs in, then checks the phone layout at 390×844 (navigator, back and rail, More, modal stacking, renaming and publishing a page, Log Viewer and Search) and that desktop at 1280×800 still has core's layout. Set `MICRO_BASE_URL`, `MICRO_USER` and `MICRO_PASSWORD` to run it elsewhere.

## Known gaps

This is a few hours' work, so expect rough edges:

- **Trees are still trees.** The navigator shows core's sidebar at full width. It isn't a drill-down list yet, and its touch targets are desktop-sized.
- **It depends on core internals.** The header, `umb-app`'s min-width and the editor fixes reach into core's shadow DOM markup, and the log viewer context is found by its token's alias, because the token isn't exported. A minor Umbraco release could break any of these. Every selector is narrow-only, so a break degrades to core's layout rather than to a broken desktop.
- **Footers can take three lines.** In a modal, Close, Save and preview, Save, and Save and publish wrap onto up to three rows.
- **Some modals are still too wide.** The schedule publish, unpublish and element schedule modals set `min-width: 600px`. Wide tables inside editors (such as index search results) scroll sideways.
- **Some sections have no icon.** The tab bar picks icons for core sections by alias. Sections from other packages get a folder icon.
- **Umbraco 19 only.** Nothing has been tried on 17 or 18. Search there is a Settings dashboard (`Umb.Dashboard.ExamineManagement`), not the collection Micro replaces, so that view at least would need a separate version.

## Licence

[MIT](LICENSE)

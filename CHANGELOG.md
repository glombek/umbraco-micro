# Changelog

## Unreleased

## 0.1.3 (2026-12-21)

- **A collection's List view shows its values.** Columns that truncate long text, such as Last edited and Updated by in the Blog collection, showed only a couple of letters on phones. Every column, including custom ones, now gets the card's full width.
- **List rows look like blocks.** The icon sits beside the name, centred on it, the name lines up with the values under it, and the item's actions are one 44px … at the end of the name's line, opening the actions sheet (Create among them), instead of … and + on a line of their own.
- **Collections open in their card view on phones,** when they have one, even if their configuration lists another view first. A view you pick is remembered as before.
- **Card actions show without hovering** at phone sizes, not only on touch screens.
- The test sites add a Collection page, whose collection lists List before Grid and has a custom Summary column.

## 0.1.2 (2026-12-21)

- **A clearer package listing.** The Umbraco Marketplace and NuGet call the package "Umbraco Micro - Mobile-friendly Backoffice", with a description that says what it does. The README is now a short page on what Micro does, why you'd install it and how, with screenshots; the full list of changes, how it works and how to develop it moved to `docs/FEATURES.md`, `docs/HOW-IT-WORKS.md` and `docs/DEVELOP.md`.
- **Screenshots show on NuGet.** The README's images and links are absolute URLs on GitHub, as NuGet hid the relative ones as "not from trusted domains". CI checks they point at files that exist (`tools/check-listing.cjs`).

## 0.1.1 (2026-12-19)

- **A new icon, closer to Umbraco's logo.** A white µ in Lato Bold, the font of umbraco.com and the backoffice, whose stems are about as thick as the U in Umbraco's logo, in a navy circle like that logo's, replacing the serif µ on a rounded square. The home screen icons match; on iOS and Android they fill the square, which the phone crops to its own shape. `node tools/icons.cjs` renders every PNG from `icon.svg`.
- **The NuGet package names its author,** Joe Glombek, rather than its package ID.
- **Umbraco Marketplace listing details.** `umbraco-marketplace.json` gives the listing its category (Editor Tools), tags, documentation and issue links, and the README's screenshots.
- **Releases take their version from the tag.** Pushing `v1.2.3` sets the version in the NuGet package, both `umbraco-package.json` files and the client's `package.json`. The repo keeps `0.0.0-dev`.

## 0.1.0 (2026-12-19)

The first release: a phone-sized backoffice for Umbraco 17, 18 and 19.

- **The timed-out sign-in screen is centred.** Core pads its layout on the left for the desktop's side image, which phones don't show, so the form sat 32px right of centre.
- **No zooming into text fields on iPhone.** Safari on iOS zoomed the page in whenever a text field under 16px got focus, on the login screen and in the editors. Micro now sets the viewport's maximum scale to 1 on iOS only, which stops that zoom and still allows pinch zoom. It runs from a second, public package (`App_Plugins/Umbraco.Community.Micro.Login`), so it loads on the login screen too. Other browsers don't zoom on focus, so their viewport is left alone.
- **Collections open as collections.** In the drill-down, the chevron of a document whose type has a collection (Blog) opens its Collection view, with core's filter, paging and views, instead of listing its children. Core's own tree does the same.
- **The tab bar is spaced like a phone's.** Icons (20px) sit near the top with their labels just under them, rather than bunched in the middle, and the current section has a soft pill behind its icon instead of a marker on the bar's top edge.
- **Editor headers look like a phone app's.** The name field fills the header's row and is 44px tall, beside a 44px …. The views (Content, Info, Overview, Search...) are a segmented control on a row of their own instead of icon-only tabs squeezed beside the name, with labels and no underline. Text boxes everywhere are 44px tall on phones.
- **A block list's … is part of the block.** It sits inside the card at its right end, as a 44px target, instead of beside it, and the card fills the row, so names and descriptions get more room.
- **The publish hang isn't only Umbraco 17's.** It happened locally on 19: after a rename, core's redirect insert waited 30 seconds for SQLite's lock and failed with "database is locked". All three test sites now turn off redirect URL tracking.
- **Test sites: seeding the Blocks page retries.** On a fresh Umbraco 18 install in CI, saving the page raced the starter kit's migration and core's cache refresher threw, so the page was saved but never published and every block test failed. Seeding now tries up to five times and publishes a page that was saved but not published.
- **Document type designer fits a phone.** Its tabs get a row of their own instead of a few letters beside Compositions and Reorder, and a group's sort order number (or delete) stays beside its name. Reorder mode's sort order numbers, core's alternative to dragging, are tested on phones for tabs, groups and properties.
- **CI on Umbraco 17: the publish hang is core's redirect tracking.** The state captured when it hung again shows the publish stuck inserting a redirect for the renamed page's old URL, waiting on a SQLite lock, while holding the gate that every content save and publish passes. The Umbraco 17 test site turns off redirect URL tracking, so the rename test no longer takes that path. Details in `docs/BACKLOG.md`.
- **Block grids, single blocks and blocks in rich text get the … menu.** On phones, their action bar is one … button in the block's top right corner, opening the block's actions as a menu above the tab bar, as block list rows do. A block grid's sort mode has up and down buttons, moving a block within its area. Tapping a block's … in a rich text editor no longer hides the tab bar as if you were typing.
- The test sites create a page (Blocks) with a block grid, a single block and a rich text editor with blocks, for the e2e tests, as Clean has none of them.
- **CI on Umbraco 17.** A run failed when the server published a page but never answered the request, and the retry's publish hung too. It hasn't happened again and couldn't be reproduced locally, so the suite now records it when it does: tests that save, publish or sort fail after 20 seconds without an answer, and attach the site's thread stacks and pending async calls (CI installs `dotnet-stack` and `dotnet-dump`). The Examine test waits for its index rebuild to finish, so the rebuild no longer overlaps the tests after it, and CI waits for Umbraco to report `Run` before testing, rather than for the maintenance page shown during the first start's upgrade.
- **Block actions behind a … button.** On phones, a block list row shows one … button instead of its row of actions. The button opens them as a menu above the tab bar, built from the actions the block actually has, so other packages' block actions appear too. Cards take nearly the full row.
- **Move blocks without dragging.** In a block list's sort mode (Sort mode, in the property's … actions), each row on a phone has up and down buttons. They reorder the blocks as a drag does.
- **Sort children without dragging.** On phones, each row in Sort children has up and down buttons in place of the drag grip, and shows its date as one small line, so a row takes half the height. The dialog saves the order as it does after a drag.
- **CI.** A GitHub Actions workflow builds and packs the package, and runs the e2e suite against the Umbraco 17, 18 and 19 test sites.
- **The tab bar steps aside while you type.** On a touch screen, tapping into a text field hides the tab bar, so the editor gets that height back above the keyboard; it returns when the field loses focus. A field that focuses itself as a page loads doesn't count, since no keyboard opens for it.
- Workspaces with nothing in their footer (the Document Types collection, the Search overview) no longer leave a blank band above the tab bar.
- **Tidier phone shell, closer to the design mockups.** The More tab shows an ellipsis (core's "more" symbol) sized like the other tab icons, instead of a µ that read as the Packages icon. The More sheet is headed "More", has a line between sections and highlights the open section across its full width.
- Navigator menu headings (Structure, Templating, Content...) are small uppercase labels instead of 70px-tall headers, lined up with the rows' icons, and tree rows in the navigator have a line between them. The vertical lines beside expand chevrons, in the navigator and the drill-down, are gone, and so is the shadow on the rail back to the open editor.
- The drill-down's title is heavier and lines up with its … and + actions.
- Footer buttons wrap together, so a document opened in a modal takes two footer rows instead of three (Close no longer gets a row of its own), and a document's footer fits one row at 360px. Save and preview and Close get the smaller padding too.
- Document cards in collection views are as tall as their content instead of 180px, so about twice as many fit on screen.
- Publishing and reference dialogs keep a 12px margin from the screen's edges.
- Icon-only view tabs are 48px wide instead of 70px, so on a 360px phone they stay on the name's row.
- Table cards leave out columns with no value, so an empty table's "No items" row doesn't list bare column names. A read-only alias (relation types) truncates instead of running off screen.
- The user group editor's header fits a phone: a smaller icon button, and name fields that shrink, so its … menu stays on screen.
- Global search's types are one row that scrolls sideways on phones, instead of four rows above the results.
- Properties have half core's space between them on phones, so more of a page fits on screen.
- Footer buttons have half core's side padding on phones, so a document's Save and preview, Save, and Save and publish fit on one row.
- Block list cards no longer run under their actions, line up whether a block has three actions or four, and show names over two lines. Names on picked-item cards also take two lines.
- **Code editors fit.** Templates, partial views, scripts and stylesheets run edge to edge on phones, the template toolbar wraps, and the code editor hides its minimap. Box headers wrap their actions under the headline instead of squeezing it.
- **Umbraco 17 and 18.** The package targets .NET 10 for Umbraco 17 and 18 as well as .NET 11 for 19, with the same client. Before 19, Examine Management search results are cards. Test sites run Umbraco 18.4 with Clean 8 and 17.9 with Clean 7, and the e2e suite runs against any of them (`MICRO_UMBRACO=17` or `18`).
- The pins test pins whichever section is fourth, since that differs between versions.
- Drill-down rows show core's entity signs, as tree rows do: pending changes, scheduled publishing and restricted access. They replace Micro's own lock.
- Going up a drill-down level marks, and scrolls to, the row you came through.
- On touch screens, tree rows in the navigator always show their … and + actions. Core only shows them on hover, or once the item is open.
- The rollback dialog stacks its versions above the selected version, with each value under its alias.
- Redirect URL management shows a card per redirect.
- On touch screens, picked items (documents, elements, members...) always show Remove, and properties always show their … menu. Core shows both on hover.
- The media picker shows two thumbnails per row, and its toolbar fits.
- Modal headlines keep the header's height when their tabs wrap below, as in Add content.
- A media item's file field no longer runs off screen; core gives it a 400px minimum width.
- Drill-down levels stop listening for tree changes once they close.
- **Drill-down navigator.** A tree item's expand chevron is a 48px target on the right of its row, and opens the item's children as a screen of their own, with an up button. Rows keep their … and + actions. The open item is highlighted, unpublished documents are dimmed and protected ones show a lock. Lists load 50 at a time and reload after create, delete, move or sort. In an editor, back names the level you came from and returns to it.
- **Pinned tabs.** Pin up to four sections from the More sheet to choose the tab bar's tabs. Pins are kept in the browser.
- **Menus are sheets.** Dropdown menus, such as the … entity actions, open along the bottom of the screen above the tab bar.
- **Dialogs fit.** Publish, unpublish, schedule, publish with descendants and references dialogs drop their 460–600px minimum widths. Dialog padding is smaller and their buttons wrap.
- **Tables become cards.** `umb-table` rows show each value under its column name.
- **Lists and views fit.** Content list views show one card per row and media grids two per row. Collection toolbars scroll sideways when their filters don't fit. Info and details views are one column. Workspace view tabs move to their own row when they'd crowd the name.
- **No hover needed.** On touch screens, actions that core only shows on hover are always visible. Block list rows put them beside the label and drop Edit, which does the same as tapping the row.
- **Sideways phones.** Screens under 500px tall get the phone layout too, with an icon-only tab bar and shorter headers.
- **Add to Home Screen.** A web app manifest, µ icons and a theme colour, so the backoffice can be installed and opens standalone.
- **Tests.** The Playwright suite covers the drill-down, pins, menus, dialogs, tables and installability, and waits on the publish request rather than its toast.
- Bottom tab bar with a More sheet in place of the header.
- Navigator and editor screens for every core section, with back and a rail to the open editor.
- Sidebar modals stack from the right with a 10px strip of each layer showing.
- Editor headers, tabs and footers fit a phone.
- Log Viewer search and the Search index list replaced in their own places with phone views.
- Playwright end-to-end tests for phone and desktop.

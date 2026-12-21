# Umbraco Micro: a mobile-friendly backoffice

**Umbraco Micro** (`Umbraco.Community.Micro`) makes the Umbraco backoffice work on a phone. Install it, open `/umbraco` on your phone, and you get a phone-style layout: a tab bar along the bottom, full-width lists you drill into, and Umbraco's own editors sized to fit. On a laptop or desktop the backoffice is unchanged.

| Edit content | Browse a tree | Switch section | Stacked editors |
|---|---|---|---|
| ![Editing a page on a phone, with Save and publish above the tab bar](https://raw.githubusercontent.com/glombek/umbraco-micro/claude/micro-barebones/docs/screenshots/3-editor.png) | ![A list of document types, drilled into the Pages folder](https://raw.githubusercontent.com/glombek/umbraco-micro/claude/micro-barebones/docs/screenshots/7-drill.png) | ![The More sheet listing every section](https://raw.githubusercontent.com/glombek/umbraco-micro/claude/micro-barebones/docs/screenshots/2-more.png) | ![A document opened from another editor, with the layers underneath showing as strips on the left](https://raw.githubusercontent.com/glombek/umbraco-micro/claude/micro-barebones/docs/screenshots/4-modals.png) |

## Why install it

Umbraco's backoffice is built for a desktop. On a phone it lays itself out 920px wide and zooms out, so the header, section sidebar and trees are too small to read or tap. Micro is for editors who need to fix a typo, publish a page or check the logs when they're away from their desk.

## What it does

On screens under 800px wide, or under 500px tall (a phone held sideways), Micro:

- **Replaces the header with a tab bar.** Your first sections are tabs; **More** lists every section and the header's search, help and user menu. You can pin the sections you use.
- **Turns trees into lists you drill into.** Each folder opens as a full-width screen with large rows, instead of a narrow tree nesting deeper and deeper. Back buttons say where they go.
- **Fits Umbraco's own editors to the screen.** Documents, media, blocks, pickers, dialogs and tables are resized, not rebuilt, so property editors from other packages keep working. Menus open as sheets along the bottom, and actions that need a mouse hover are always visible.
- **Stacks editors from the right, as on desktop,** with a strip of each layer left showing so you can tell how deep you are.
- **Makes the Log Viewer and Search indexes usable,** with a searchable log list and index cards with Rebuild, in their usual places under Settings.

The backoffice can also be added to your home screen and opens without the browser's address bar. The [full list of changes](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/docs/FEATURES.md) covers every screen.

Micro adds no server code, settings or database changes. It's a backoffice extension that only acts on phone-sized screens, and removing the package returns the backoffice to normal.

## Install

```
dotnet add package Umbraco.Community.Micro
```

Restart the site, then open the backoffice on your phone. There's nothing to configure.

Micro supports **Umbraco 17, 18 and 19**.

## Status

Micro is new (0.1) and works end to end, with rough edges:

- So far it has been tested in Chromium's phone emulation, not on a real iPhone or Android phone.
- It styles parts of Umbraco's internal markup, so a minor Umbraco release could undo some of its fixes. Desktop isn't affected if that happens.

The [known gaps](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/docs/FEATURES.md#known-gaps) list the rest. Please [report issues on GitHub](https://github.com/glombek/umbraco-micro/issues).

## More

- [Every change Micro makes, and known gaps](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/docs/FEATURES.md)
- [How it works](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/docs/HOW-IT-WORKS.md)
- [Developing Micro and running the tests](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/docs/DEVELOP.md)
- [Changelog](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/CHANGELOG.md)

Licensed under [MIT](https://github.com/glombek/umbraco-micro/blob/claude/micro-barebones/LICENSE).

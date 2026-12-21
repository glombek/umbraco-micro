# Working on Umbraco.Community.Micro

Micro is an Umbraco package that replaces the backoffice's chrome on phones (under 800px wide or under 500px tall) and leaves desktop as core's backoffice. `README.md` is the short listing for people choosing the package; NuGet shows it too. The detail is in `docs/`: `FEATURES.md` (every change on a phone, and the known gaps), `HOW-IT-WORKS.md` (how each piece works) and `DEVELOP.md` (how to run and test it). Read those first. `CHANGELOG.md` lists every change under Unreleased. `docs/BACKLOG.md` is the open work.

## Where things stand

- **Repo:** `glombek/umbraco-micro`, moved from `glombot/umbraco-micro`. MIT licence. Work so far is on the branch `claude/micro-barebones`. There is no pull request. 0.1.0 is the first release: pushing a `v*` tag runs `.github/workflows/release.yml`, which sets every version number from the tag (the repo keeps `0.0.0-dev`), packs, pushes to NuGet by trusted publishing (the `NUGET_USER` secret names the nuget.org account) and creates the GitHub release from that version's CHANGELOG section, which must exist. `umbraco-marketplace.json` holds the Umbraco Marketplace listing details; the Marketplace reads it from the default branch.
- **CI:** `.github/workflows/ci.yml` packs the package and runs the e2e suite on fresh installs of the Umbraco 17, 18 and 19 test sites.
- **Last known CI result:** `36bd314` passed on 17 and 19; 18 failed because the Blocks page seeding raced the starter kit on a fresh install (now retried). The publish hang after a rename (core redirect tracking, SQLite lock) also happened locally on 19, so all three test sites turn off redirect URL tracking (`docs/BACKLOG.md`, item 1).
- **Phones:** nothing has been tried on a real phone. The owner will test from a laptop. All checks so far are Chromium's phone emulation.

## The owner's decisions so far

- **Name and branding:** package `Umbraco.Community.Micro`; the icon is a white µ in Lato Bold (Umbraco's brand font), kept as an outline so it doesn't need the font, centred on its visual weight, in a navy (`#1b264f`) circle (`icon.svg`; `node tools/icons.cjs` renders `icon.png` and the home screen icons from it). The tab bar's More tab uses an ellipsis, not µ.
- **Versions:** target Umbraco 19, 18 and 17. Each must keep passing.
- **Priorities:** content editing first, then the Log Viewer and Search (index rebuilds). Everything else is secondary.
- **Modals:** they stack from the right, as on desktop, with a strip of each layer showing on the left. They don't come up from the bottom.
- **Replace in place:** replace core screens in their native positions (Log Viewer search, Search indexes). Don't add custom tabs or sections.
- **Reuse core:** reuse core's editors and redesign navigation (menus, trees, drill-down, tab bar).
- **Regenerating markup:** it's fine to hide core's markup and render Micro's own from the same config or values, where that makes sense.
- **Extension points:** every extension point can have items added or removed by other packages. Never hardcode a list of actions, sections, views and so on. Build menus from what's registered or rendered. Example: the block ⋯ menu reads the rendered `umb-block-action`s.
- **Browser:** test in Chromium only. Don't install or run WebKit or Firefox.
- **Mockups:** an early design canvas on claude.ai (artifact slug `fd4b6e4d-79bb-40b6-8146-83b1967595ba`) sets the look:
  - small uppercase section labels;
  - thin row dividers;
  - plain chevrons;
  - an ellipsis More;
  - a white sheet.

  The tab bar was kept dark Umbraco blue on purpose, though the mockups have it white.

## Develop

- **Requirements:** the .NET 11 SDK, which also builds the net10.0 target for Umbraco 17/18, and Node 22.
- **Client:**
  - The client lives in `src/Umbraco.Community.Micro/Client`; build it with `npm ci && npm run build`.
  - Output goes to `src/Umbraco.Community.Micro/wwwroot/App_Plugins/`, which is gitignored, so a fresh clone must build it.
  - `npx tsc --noEmit -p .` type-checks.
- **Test sites:** they use SQLite and install unattended with the Clean starter kit on first run. Sign in as `admin@example.com` / `1234567890` (local test credentials in `appsettings.Development.json`).
  - **19:** `src/Umbraco.Community.Micro.TestSite`. Run with `ASPNETCORE_ENVIRONMENT=Development dotnet run --no-launch-profile --urls http://localhost:5050`. `bash .devcontainer/start.sh` does the same in the background, logging to `/tmp/umbraco.log`.
  - **18 and 17:** `...TestSite18` and `...TestSite17` sign in over HTTPS only. Run them on `https://localhost:5051` and `https://localhost:5052` with a dev certificate (`dotnet dev-certs https`).
  - **Fresh database:** delete `umbraco/Data` in a site to get a fresh install, as CI has.
  - **Test content:** Clean has no block grid, single block or blocks in rich text, so `src/TestSiteContent/MicroTestContent.cs` (linked into all three sites) creates a "Blocks" page with them, with fixed keys, once the runtime reaches Run. Tests open it as `BLOCKS` (`tests/e2e/specs/helpers.ts`). Add to it rather than editing Clean's pages.
- **E2E suite:** `tests/e2e` (Playwright, Chromium):
  - 19: `npx playwright test --trace off`;
  - 18: `MICRO_UMBRACO=18 MICRO_BASE_URL=https://localhost:5051 ...`;
  - 17: as 18, with `17` and port 5052.

  Add a test with every change. Run the whole suite on 19, and on 17 and 18 when a change touches anything version-specific.
- **Screenshots:**
  - `node tools/shoot.cjs name=route` writes phone-sized shots to `tools/shots/`; `W=360 H=780` gives a small phone.
  - `node tools/screenshots.cjs [name]` retakes the README's `docs/screenshots` at 2x.
  - Look at the screens after a change; tests don't catch a cluttered layout.
- **Codespaces:** `.devcontainer/` runs the 19 site in a codespace on port 5050. It's untested in a real codespace.
  - The 19 test site trusts `X-Forwarded-*` headers when `Micro:BehindProxy` is set and `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`, so the backoffice signs in through Codespaces' port forwarding.

## Gotchas

- **Sign-ins revoke each other:** each sign-in revokes the same user's earlier tokens. Running the e2e suite logs out the screenshot tools and vice versa: they just sign in again. `tests/e2e/.auth/state.json` holds the suite's last sign-in.
- **Index after a fresh install:** straight after a fresh install, Examine's External index lacks the starter kit's pages until rebuilt. Tests that search must rebuild or wait.
- **Lifecycle callbacks:** a custom element's lifecycle callbacks (`connectedCallback` and the rest) are read once, when the element is defined, so patching them on the prototype later does nothing. Patch Lit's `firstUpdated`, `render` and other methods instead. Lit looks those up on each call.
- **Shadow DOM:**
  - Core elements are Lit elements in shadow DOM. Add CSS with `patchElementStyles(tag, css)` (`styles/patch-element-styles.ts`). It adds to the element's `elementStyles` and adopts the sheet into existing instances. A tag a version doesn't have is simply never patched.
  - Outer-shadow rules on a host beat that element's own `:host` rules.
- **Scope:** wrap every change in the narrow media query (`MICRO_NARROW_QUERY` in `narrow.ts`) or the narrow condition, so desktop stays core's. Touch-only changes use `(hover: none)`.
- **Locators:** Playwright's CSS locators pierce shadow roots. Some hosts are `display: contents` or zero-size, so assert on what's inside them, or on the URL. Core's labels differ between versions (e.g. `View actions for 'Home'` with quotes), so match them with a regex.
- **Programmatic focus:** a document's name field focuses itself when the document opens. Anything reacting to focus (the typing watch) must ignore focus the person didn't tap into.
- **No WebKit:** WebKit isn't installed here, and the owner asked for Chromium only.

## Conventions

- **Each change:**
  - code;
  - a test;
  - a CHANGELOG Unreleased entry;
  - `docs/FEATURES.md` and `docs/HOW-IT-WORKS.md` updated where they describe the behaviour, how it works or a known gap, and the README only when the change belongs in its short summary;
  - screenshots retaken at 2x if they show the change.
- **Commits:** small, with plain messages. Don't put model names in code, docs or commits.
- **README links:** the README's images and links are absolute URLs on the default branch, because NuGet hides relative and untrusted images. `node tools/check-listing.cjs` (run in CI) checks them and the Marketplace screenshots.
- **Style:** the client uses tabs, single quotes and Prettier's style. Some older specs use double quotes; follow the file you're in.

# Developing Micro

## Try it from a phone

The repo has a dev container that runs the Umbraco 19 test site in a GitHub codespace, so you can try Micro with nothing but a phone:

1. On GitHub, open the repo, pick the branch, then **Code → Codespaces → Create codespace**.
2. Wait for the build, about five minutes the first time. The site then installs Umbraco and the Clean starter kit on its own.
3. Open the **Ports** tab (or the codespace's URL with port 5050), open port 5050, and add `/umbraco`.
4. Sign in as `admin@example.com` with the password `1234567890`.

The port is private: only you, signed in to GitHub, can open it. Stop the codespace when you're done, as it counts against your Codespaces hours.

## Run the test sites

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

## End-to-end tests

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

The test sites add a Blocks page to Clean's content, with a block grid, a single block and a rich text editor with blocks (`src/TestSiteContent`), for the block tests, and a Collection page whose collection lists List before Grid and has a custom Summary column, for the collection tests.

The suite logs in, then checks the phone layout at 390×844 and that desktop at 1280×800 still has core's layout. On the phone it covers the navigator, back and the rail, the drill-down, More, installability, modal stacking, dialogs fitting, renaming and publishing a page, Log Viewer and Search. Set `MICRO_BASE_URL`, `MICRO_USER` and `MICRO_PASSWORD` to run it elsewhere.

GitHub Actions (`.github/workflows/ci.yml`) packs the package and runs the suite against all three test sites on every push. It waits for each site's runtime to report `Run`, not just for `/umbraco` to answer, which it does with a maintenance page during the first start's upgrade.

Tests that save, publish or sort wait 20 seconds for the server's answer (`answered` in `specs/helpers.ts`). If it doesn't come, the test fails saying so, and, when `MICRO_SITE_PID` names the site's process and `dotnet-stack` and `dotnet-dump` are installed (as in CI), attaches the site's thread stacks (`server-stacks.txt`) and pending async calls (`server-async.txt`) to the test's results. That's how a hang on Umbraco 17 was traced to core's redirect tracking after a rename, which all three test sites turn off (it happened on 19 too).

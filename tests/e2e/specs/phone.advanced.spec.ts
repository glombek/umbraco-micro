import { test, expect } from "@playwright/test";
import { UMBRACO, open } from "./helpers.js";

test("Log Viewer search is the phone list, and level chips filter it", async ({
  page,
}) => {
  await open(page, "section/settings/workspace/logviewer/view/search");
  const view = page.locator("umb-micro-log-search-view");
  await expect(view).toBeVisible();
  await expect(page.locator("umb-log-viewer-search-view")).toHaveCount(0);

  await view.locator(".chip[data-level=Information]").click();
  await expect(view.locator(".chip[data-level=Information]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(view.locator(".log").first()).toBeVisible();
  // The list reloads after the filter changes, so wait for it to settle.
  await expect
    .poll(
      async () =>
        new Set(
          await view
            .locator(".log")
            .evaluateAll((els) =>
              els.map((el) => el.getAttribute("data-level")),
            ),
        ),
    )
    .toEqual(new Set(["Information"]));

  await view.locator(".log .summary").first().click();
  await expect(view.locator(".log .details").first()).toBeVisible();
});

test("Search lists the indexes as cards that open the index", async ({
  page,
}) => {
  test.skip(UMBRACO < 19, "Search is a workspace from Umbraco 19");
  await open(page, "section/settings/workspace/search-root");
  const view = page.locator("umb-micro-search-index-list-view");
  await expect(view.locator("li")).toHaveCount(5);
  await view.getByText("Umb_Content", { exact: true }).click();
  await expect(page).toHaveURL(/search-index\/edit\/Umb_Content/);
});

test("tables become cards with each value under its column name", async ({
  page,
}) => {
  await open(page, "section/settings/workspace/language-root");
  const cell = page
    .locator('umb-table uui-table-cell[data-label="ISO Code"]')
    .first();
  await expect(cell).toContainText("en-US");
  await expect(page.locator("umb-table uui-table-head")).toBeHidden();
  const label = await cell.evaluate(
    (el) => getComputedStyle(el, "::before").content,
  );
  expect(label).toBe('"ISO Code"');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("Umbraco 17 and 18 Examine search results are cards", async ({ page }) => {
  test.skip(
    UMBRACO >= 19,
    "Examine Management is the Search dashboard before Umbraco 19",
  );
  await open(page, "section/settings/dashboard/examine-management");
  await page.getByText("ExternalIndex", { exact: true }).click();
  const searcher = page.locator("umb-dashboard-examine-searcher");
  const search = async () => {
    await searcher.locator("uui-input input").fill("home");
    await searcher.getByRole("button", { name: "Search" }).click();
  };
  const name = searcher
    .locator("uui-table-row")
    .first()
    .locator("uui-table-cell")
    .nth(2);
  await search();
  // Straight after a fresh install (as in CI) the index doesn't have the starter kit's pages yet: rebuild it,
  // and wait for the rebuild to finish, so it doesn't overlap the tests that save and publish.
  if (!(await name.isVisible({ timeout: 3000 }).catch(() => false))) {
    test.setTimeout(180_000);
    // The dashboard polls the index every 5 seconds while it rebuilds.
    const rebuilt = page.waitForResponse(
      async (r) =>
        r.request().method() === "GET" &&
        /\/indexer\/ExternalIndex$/.test(new URL(r.url()).pathname) &&
        (await r.json()).healthStatus?.status !== "Rebuilding",
      { timeout: 150_000 },
    );
    const started = page.waitForResponse(
      (r) => r.request().method() === "POST" && /\/indexer\/ExternalIndex\/rebuild$/.test(new URL(r.url()).pathname),
    );
    await page.getByRole("button", { name: "Rebuild index" }).click();
    const confirm = page.locator("umb-confirm-modal, uui-dialog").getByRole("button", { name: /Rebuild|Confirm|OK/ });
    if (await confirm.first().isVisible({ timeout: 2000 }).catch(() => false)) await confirm.first().click();
    expect((await started).ok()).toBe(true);
    await rebuilt;
    await search();
  }
  await expect(name).toBeVisible();
  await expect(searcher.locator("uui-table-head")).toBeHidden();
  const box = (await name.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("the template editor runs edge to edge, without a minimap", async ({
  page,
}) => {
  await open(page, "section/settings/workspace/template-root");
  await page.getByText("Master", { exact: true }).first().click();
  await expect(page).toHaveURL(/template\/edit\//);
  const editor = page.locator("umb-code-editor");
  await expect(editor.locator(".monaco-editor").first()).toBeVisible();
  await expect
    .poll(() => editor.evaluate((el: any) => el.disableMinimap))
    .toBe(true);
  const box = await page
    .locator("umb-template-code-editor-workspace-view uui-box")
    .boundingBox();
  expect(Math.round(box!.width)).toBe(page.viewportSize()!.width);
});

test("a user group's header fits, with its actions on screen", async ({ page }) => {
	await open(page, 'section/user-management');
	await page.getByText('User Groups', { exact: true }).first().click();
	await page.getByText('Editors', { exact: true }).first().click();
	await expect(page).toHaveURL(/user-group\/edit\//);
	const name = page.locator('umb-user-group-workspace-editor div#editors');
	await expect(name).toBeVisible();
	const width = page.viewportSize()!.width;
	expect((await name.boundingBox())!.x + (await name.boundingBox())!.width).toBeLessThanOrEqual(width);
	const actions = page.locator('umb-workspace-entity-action-menu').first();
	await expect(actions).toBeVisible();
	const box = (await actions.boundingBox())!;
	expect(box.x + box.width).toBeLessThanOrEqual(width);
});

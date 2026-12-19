import { test, expect } from "@playwright/test";
import { FEATURES, HOME, answered, modalEdges, open } from "./helpers.js";

test("renames and publishes a page", async ({ page }) => {
  const url = `section/content/workspace/document/edit/${FEATURES}/invariant`;
  const name = () => page.locator("#name-input input").first();
  await open(page, url);
  const original = await name().inputValue();
  const publish = page
    .getByRole("button", { name: "Save and publish" })
    .first();
  /** Clicks Save and publish and waits for the server to publish (the toast can come and go quickly). */
  const saveAndPublish = async () => {
    const published = await answered(page, "PUT", /\/document\/[^/]+\/(update-and-)?publish$/, () => publish.click());
    expect(published.ok()).toBe(true);
  };

  try {
    await name().fill(`${original} (phone test)`);
    await expect(publish).toBeInViewport();
    await saveAndPublish();

    await open(page, url);
    await expect(name()).toHaveValue(`${original} (phone test)`);
  } finally {
    await open(page, url);
    await name().fill(original);
    await saveAndPublish();
  }
});

test("stacks sidebar modals with a strip of each layer showing on the left", async ({
  page,
}) => {
  await open(page, `section/content/workspace/document/edit/${HOME}/invariant`);
  await page.locator("umb-block-list-entry").first().click();
  await expect.poll(() => modalEdges(page)).toEqual([12]);

  await page
    .locator("uui-modal-sidebar")
    .getByText("Blog", { exact: true })
    .first()
    .click();
  await expect.poll(() => modalEdges(page)).toEqual([12, 22]);

  // The top layer's footer actions are all on screen.
  await expect(
    page
      .locator("uui-modal-sidebar")
      .last()
      .getByRole("button", { name: "Save and publish" }),
  ).toBeInViewport();
});

test("publishing dialogs fit the screen", async ({ page }) => {
  await open(
    page,
    `section/content/workspace/document/edit/${FEATURES}/invariant`,
  );
  await page
    .locator(
      "umb-workspace-action-menu #popover-trigger, umb-workspace-action-menu uui-button",
    )
    .last()
    .click();
  await page.getByText("Schedule publish").last().click();
  const dialog = page.locator("umb-document-schedule-modal");
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Close" }).last().click();
});

test("rollback lists versions above the selected version, inside the screen", async ({
  page,
}) => {
  await open(page, `section/content/workspace/document/edit/${HOME}/invariant`);
  await page.locator("umb-workspace-entity-action-menu").first().click();
  await page.locator("umb-entity-action-list").getByText("Rollback").click();
  const modal = page.locator("umb-content-rollback-modal");
  const versions = modal.locator("#box-left");
  const selected = modal.locator("#box-right");
  await expect(selected.locator("uui-table-row").first()).toBeVisible();
  await expect.poll(() => modalEdges(page)).toEqual([12]);

  const top = (await versions.boundingBox())!;
  const below = (await selected.boundingBox())!;
  expect(below.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
  expect(below.x + below.width).toBeLessThanOrEqual(390);
  await modal.getByRole("button", { name: "Cancel" }).click();
});

test("picked items show Remove without hovering", async ({ page }) => {
  // The first blog article's author and categories (the articles differ between Clean versions).
  await open(page, "section/content");
  await page.locator("umb-section-sidebar #caret-button").first().click(); // Home
  const drill = page.locator("umb-micro-drill");
  await drill.locator("li", { hasText: "Blog" }).locator(".drill").click();
  // Blog is a collection, so its chevron opens its Collection view.
  await page.locator("umb-collection uui-card-content-node").first().click();
  await expect(page).not.toHaveURL(/view\/collection/);
  await expect(
    page.locator("umb-content-workspace-view-edit uui-tab:visible").first(),
  ).toBeVisible();
  // Clean 8 and later keep the pickers on an Article Details tab; Clean 7 on the Content tab.
  const details = page.locator(
    "umb-content-workspace-view-edit uui-tab:visible",
    { hasText: "Article Details" },
  );
  if (await details.count()) await details.click();
  const ref = page.locator("umb-property uui-ref-node").first();
  await expect(ref).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove" }).first(),
  ).toBeVisible();
  await expect
    .poll(() =>
      ref.evaluate(
        (el) =>
          getComputedStyle(el.shadowRoot!.querySelector("#actions-container")!)
            .opacity,
      ),
    )
    .toBe("1");
});

test("a block card's … button sits inside the card, at its right end", async ({
  page,
}) => {
  await open(page, `section/content/workspace/document/edit/${FEATURES}`);
  const entries = page.locator("umb-block-list-entry");
  await expect(entries.first()).toBeVisible();
  const rows = await entries.evaluateAll((els) =>
    els.slice(0, 6).map((el) => {
      // The card is rendered inside the block's extension slot, in a shadow root of its own.
      const slot = el.shadowRoot!.querySelector("umb-extension-slot")!;
      const ref = (slot.shadowRoot ?? slot).querySelector("umb-ref-list-block")!;
      const node = ref.shadowRoot!.querySelector("uui-ref-node")!;
      const card = node.getBoundingClientRect();
      const text = node.shadowRoot!.querySelector("#content")!.getBoundingClientRect();
      const more = el
        .shadowRoot!.querySelector("#micro-block-more")!
        .getBoundingClientRect();
      return {
        card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
        more: { left: more.left, right: more.right, top: more.top, bottom: more.bottom, width: more.width, height: more.height },
        textRight: text.right,
        rowRight: el.getBoundingClientRect().right,
      };
    }),
  );
  for (const { card, more, textRight, rowRight } of rows) {
    // The card fills the row, and the button is within its border.
    expect(Math.round(card.right)).toBe(Math.round(rowRight));
    expect(more.left).toBeGreaterThan(card.left);
    expect(more.right).toBeLessThanOrEqual(card.right);
    expect(more.top).toBeGreaterThanOrEqual(card.top);
    expect(more.bottom).toBeLessThanOrEqual(card.bottom);
    expect(more.width).toBeGreaterThanOrEqual(44);
    expect(more.height).toBeGreaterThanOrEqual(44);
    // The block's name and description stop before the button.
    expect(textRight).toBeLessThanOrEqual(more.left + 1);
  }
});

test("a document's footer buttons fit on one row", async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${FEATURES}`);
	const tops = await Promise.all(
		['Save and preview', 'Save', 'Save and publish'].map(async (name) => {
			const button = page.getByRole('button', { name, exact: true }).last();
			await expect(button).toBeVisible();
			return Math.round((await button.boundingBox())!.y);
		}),
	);
	expect(new Set(tops).size).toBe(1);
});

test.describe('on a 360px phone', () => {
	test.use({ viewport: { width: 360, height: 780 } });

	test("an editor's name fills its row, with views as a segmented control below", async ({ page }) => {
		await open(page, `section/content/workspace/document/edit/${FEATURES}`);
		const name = page.locator('#name-input').first();
		await expect(name).toBeVisible();
		const nameBox = (await name.boundingBox())!;
		const more = (await page.locator('umb-workspace-entity-action-menu').getByRole('button').first().boundingBox())!;
		// A 44px text box taking the row's width, beside a 44px … target.
		expect(nameBox.height).toBeGreaterThanOrEqual(44);
		expect(nameBox.width).toBeGreaterThan(360 * 0.65);
		expect(more.width).toBeGreaterThanOrEqual(44);
		expect(more.height).toBeGreaterThanOrEqual(44);
		expect(more.x + more.width).toBeLessThanOrEqual(360);

		const views = page.locator("umb-workspace-editor uui-tab-group[slot='navigation'] uui-tab");
		await expect(views.first()).toBeVisible();
		const boxes = await Promise.all((await views.all()).map(async (v) => (await v.boundingBox())!));
		for (const box of boxes) {
			// Below the name, on one row, each segment labelled and shared out across the width.
			expect(box.y).toBeGreaterThanOrEqual(nameBox.y + nameBox.height);
			expect(Math.round(box.y)).toBe(Math.round(boxes[0].y));
			expect(box.x + box.width).toBeLessThanOrEqual(360);
			expect(box.width).toBeGreaterThan(100);
		}
		await expect(views.first()).toHaveText(/\S/);
		// The selected segment is raised, with no underline.
		const active = page.locator("umb-workspace-editor uui-tab-group[slot='navigation'] uui-tab[active]").first();
		expect(await active.evaluate((t) => getComputedStyle(t).boxShadow)).not.toBe('none');
		expect(
			await active.evaluate((t) => getComputedStyle(t.shadowRoot!.querySelector('#button')!, '::before').backgroundColor),
		).toBe('rgba(0, 0, 0, 0)');
	});
});

test('a document opened from a picker wraps its footer onto two rows, Close with Save', async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${HOME}`);
	await page.locator('umb-block-list-entry').first().click();
	const picked = page.locator('uui-modal-sidebar uui-ref-node').first();
	await expect(picked).toBeVisible();
	await picked.click();
	await expect(page).toHaveURL(/ref\/document\/.*\/edit\//);
	// The document editor inside the modal; the page underneath has a document editor of its own.
	const footer = page.locator('uui-modal-sidebar umb-document-workspace-split-view umb-workspace-footer');
	const top = async (name: string) => {
		const button = footer.getByRole('button', { name, exact: true });
		await expect(button).toBeVisible();
		return Math.round((await button.boundingBox())!.y);
	};
	const close = await top('Close');
	expect(await top('Save')).toBe(close);
	expect(await top('Save and publish')).toBeGreaterThan(close);
});

test("the tab bar steps aside while typing, and the editor takes its place", async ({
  page,
}) => {
  await open(page, `section/content/workspace/document/edit/${FEATURES}/invariant`);
  const tabBar = page.locator("umb-micro-tab-bar");
  const main = page.locator("umb-backoffice-main");
  await expect(tabBar).toBeVisible();
  const before = (await main.boundingBox())!.height;

  // The name field focuses itself as the page loads; that doesn't count, as no keyboard opens.
  await expect(tabBar).toBeVisible();
  await page.locator("#name-input input").first().tap();
  await expect(tabBar).toBeHidden();
  await expect.poll(async () => (await main.boundingBox())!.height).toBeGreaterThan(before);

  // Leaving the field brings it back.
  await page.locator("#name-input input").first().blur();
  await expect(tabBar).toBeVisible();
  await expect.poll(async () => (await main.boundingBox())!.height).toBe(before);
});

test("opening a page with a tap keeps the tab bar, though its name field takes focus", async ({ page }) => {
  await open(page, "section/content");
  await page.locator("umb-micro-section #caret-button").first().click();
  await page.locator("umb-micro-drill li", { hasText: "Features" }).locator("button.open").click();
  await expect(page).toHaveURL(/workspace\/document\/edit\//);
  await expect(page.locator("#name-input input").first()).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.locator("umb-micro-tab-bar")).toBeVisible();
});

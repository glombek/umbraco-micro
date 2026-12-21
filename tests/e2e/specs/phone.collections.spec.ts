import { test, expect, type Page } from '@playwright/test';
import { COLLECTION, open } from './helpers.js';

// The test sites' Collection page lists List before Grid, with Last edited and a custom Summary column.
const openCollection = (page: Page) => open(page, `section/content/workspace/document/edit/${COLLECTION}/invariant/view/collection`);

async function switchTo(page: Page, view: 'List' | 'Grid') {
	await page.locator('umb-collection-view-bundle uui-button').filter({ visible: true }).first().click();
	await page.getByText(new RegExp(`^${view}$`)).filter({ visible: true }).first().click();
}

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

test('a collection opens in its card view on a phone, though List comes first', async ({ page }) => {
	await openCollection(page);
	await expect(page.locator('umb-collection uui-card-content-node').first()).toBeVisible();
	await expect(page.locator('umb-table')).toHaveCount(0);
});

test("a collection's List view shows every column's value in full, custom columns too", async ({ page }) => {
	await openCollection(page);
	await switchTo(page, 'List');
	const rows = page.locator('umb-table uui-table-row');
	await expect(rows.first().locator('uui-table-cell[data-label="Summary"]')).toBeVisible();
	// Columns may be custom, so check every labelled cell with a value, whatever renders it.
	const cells = await rows.locator('uui-table-cell[data-label]:not([data-label=""]):not([data-empty])').evaluateAll((els) =>
		els.map((el) => ({ label: el.getAttribute('data-label'), width: el.getBoundingClientRect().width })),
	);
	expect(cells.length).toBeGreaterThan(6);
	for (const cell of cells) expect(cell.width, cell.label ?? '').toBeGreaterThan(200);

	// A long value with no spaces stays inside its card.
	const row = rows.filter({ hasText: 'https://example.com/' });
	const url = row.locator('uui-table-cell[data-label="Summary"]');
	await expect(url).toContainText('https://example.com/');
	const urlBox = (await url.boundingBox())!;
	const rowBox = (await row.boundingBox())!;
	expect(urlBox.x + urlBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 1);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("a List row is laid out like a block: icon, name, then one … that opens the item's actions", async ({ page }) => {
	await openCollection(page);
	await switchTo(page, 'List');
	const row = 'umb-table uui-table-row';
	const icon = await box(page, `${row} uui-table-cell:not([data-label]) umb-icon`);
	const name = await box(page, `${row} uui-table-cell[data-label="Name"] uui-button`);
	const more = await box(page, `${row} umb-entity-actions-dropdown`);
	const label = await box(page, `${row} uui-table-cell[data-label="Summary"]`);

	// The icon and the … are centred on the name's line, and the … ends the row.
	expect(Math.abs(icon.y + icon.height / 2 - (name.y + name.height / 2))).toBeLessThan(4);
	expect(Math.abs(more.y + more.height / 2 - (name.y + name.height / 2))).toBeLessThan(4);
	expect(more.x).toBeGreaterThan(name.x + 150);
	expect(more.width).toBeGreaterThanOrEqual(44);
	// The name's text starts where the values under it do.
	const nameText = await page
		.locator(`${row} uui-table-cell[data-label="Name"] uui-button`)
		.first()
		.evaluate((el) => {
			const range = document.createRange();
			range.selectNodeContents(el.shadowRoot!.querySelector('#button') ?? el);
			return range.getBoundingClientRect().x;
		});
	const labelText = await page
		.locator(`${row} uui-table-cell[data-label="Summary"]`)
		.first()
		.evaluate((el) => el.getBoundingClientRect().x + parseFloat(getComputedStyle(el).paddingLeft));
	expect(Math.abs(nameText - labelText)).toBeLessThan(3);
	expect(label.x).toBeGreaterThan(icon.x);

	// Create is in the … menu rather than a + beside it.
	await expect(page.locator(`${row} umb-entity-actions-bundle uui-button[label="Create"]`).first()).toBeHidden();
	await page.locator(`${row} umb-entity-actions-dropdown`).first().click();
	await expect(page.locator('umb-entity-action-list').filter({ visible: true }).getByText(/^Create/).first()).toBeVisible();
});

test.describe('with a mouse', () => {
	test.use({ hasTouch: false, isMobile: false });

	test("card view shows each card's actions without hovering", async ({ page }) => {
		await openCollection(page);
		const card = page.locator('umb-collection uui-card-content-node').first();
		await expect(card).toBeVisible();
		await page.mouse.move(1, 1);
		const opacity = await card.evaluate(
			(el) => getComputedStyle(el.shadowRoot!.querySelector('slot[name="actions"]')!).opacity,
		);
		expect(opacity).toBe('1');
	});
});

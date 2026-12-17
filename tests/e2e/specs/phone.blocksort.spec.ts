import { test, expect } from '@playwright/test';
import { BLOCKS, FEATURES, UMBRACO, open } from './helpers.js';

const blockNames = (page: import('@playwright/test').Page) =>
	page.locator('umb-block-list-entry').evaluateAll((entries) =>
		entries.map((entry) => entry.shadowRoot?.querySelector('umb-ref-list-block')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
	);

test('block list sort mode moves blocks with up and down buttons', async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${FEATURES}/invariant`);
	const property = page.locator('umb-property').filter({ hasText: 'Content Rows' }).first();
	await property.locator('umb-property-action-menu uui-button').first().click();
	await page.locator('umb-property-action-menu').getByText('Sort mode').click();

	const first = page.locator('umb-block-list-entry').first();
	await expect(first.getByRole('button', { name: /^Move .* up$/ })).toBeDisabled();
	const original = await blockNames(page);
	await page.waitForTimeout(500);
	await page.screenshot({ path: 'test-results/blocksort.png' });

	await first.getByRole('button', { name: /^Move .* down$/ }).click();
	await expect.poll(() => blockNames(page)).toEqual([original[1], original[0], ...original.slice(2)]);

	// Back up again; nothing is saved.
	await page.locator('umb-block-list-entry').nth(1).getByRole('button', { name: /^Move .* up$/ }).click();
	await expect.poll(() => blockNames(page)).toEqual(original);
});

test('block grid sort mode moves blocks with up and down buttons', async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${BLOCKS}/invariant`);
	const property = page.locator('umb-property').filter({ hasText: 'Grid' }).first();
	await property.locator('umb-property-action-menu uui-button').first().click();
	await page.locator('umb-property-action-menu').getByText('Sort mode').click();

	const entries = page.locator('umb-block-grid-entry');
	// Each row's up button names its block.
	const names = async () =>
		(await entries.getByRole('button', { name: /^Move .* up$/ }).evaluateAll((buttons) =>
			buttons.map((b) => b.getAttribute('label') ?? ((b.getRootNode() as ShadowRoot).host as Element | undefined)?.getAttribute('label') ?? ''),
		)).map(
			(label) => label!.replace(/^Move | up$/g, ''),
		);
	await expect(entries.first().getByRole('button', { name: /^Move .* up$/ })).toBeDisabled();
	await expect(entries.last().getByRole('button', { name: /^Move .* down$/ })).toBeDisabled();
	await expect.poll(names).toEqual(['Grid one', 'Grid two', 'Grid three']);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(500);
	await page.screenshot({ path: 'test-results/gridsort.png' });
	// Each row's buttons are on screen, beside its block.
	const row = (await entries.first().getByRole('button', { name: /^Move .* down$/ }).boundingBox())!;
	expect(row.x + row.width).toBeLessThanOrEqual(390);

	await entries.first().getByRole('button', { name: /^Move .* down$/ }).click();
	await expect.poll(names).toEqual(['Grid two', 'Grid one', 'Grid three']);

	// Back up again; nothing is saved.
	await entries.nth(1).getByRole('button', { name: /^Move .* up$/ }).click();
	await expect.poll(names).toEqual(['Grid one', 'Grid two', 'Grid three']);
});

test("a block's actions are behind one … button, as a menu above the tab bar", async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${FEATURES}/invariant`);
	const entry = page.locator('umb-block-list-entry').first();
	await expect(entry.locator('#actions')).toBeHidden();
	await expect(entry.getByRole('button', { name: /^Move/ })).toHaveCount(0);

	await entry.getByRole('button', { name: /^Actions for/ }).click();
	const menu = entry.locator('#micro-block-menu');
	// The menu lists the block's actions as registered: Transfer to Library arrived in Umbraco 19.
	const expected = UMBRACO >= 19 ? [/Settings/, /Library/, /Copy/, /Delete/] : [/Settings/, /Copy/, /Delete/];
	await expect(menu.locator('uui-menu-item')).toHaveText(expected);
	await page.waitForTimeout(300);
	await page.screenshot({ path: 'test-results/block-menu.png' });
	const box = (await menu.locator('.micro-menu').boundingBox())!;
	const tabBar = (await page.locator('umb-micro-tab-bar nav').boundingBox())!;
	expect(box.y + box.height).toBeLessThanOrEqual(tabBar.y);

	// An item runs the block's own action: Settings opens the block's settings.
	await menu.locator('uui-menu-item', { hasText: 'Settings' }).click();
	await expect(menu).toBeHidden();
	await expect(page).toHaveURL(/block\/edit\/.*\/view\/settings$/);
});

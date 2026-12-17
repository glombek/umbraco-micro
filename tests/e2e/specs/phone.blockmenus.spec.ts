import { test, expect } from '@playwright/test';
import { BLOCKS, open } from './helpers.js';

/** The labels of an entry's own block actions, as core renders them in its (hidden) action bar. */
const actionLabels = (entry: import('@playwright/test').Locator) =>
	entry.evaluate((el) => {
		const bar = el.shadowRoot!.querySelector('#actions')!;
		return [...(bar.shadowRoot ?? bar).querySelectorAll('umb-block-action')].map((action) => {
			const button = action.shadowRoot?.querySelector('uui-button') ?? action.querySelector('uui-button');
			return button?.getAttribute('label') ?? '';
		});
	});

for (const [kind, tag] of [
	['block grid block', 'umb-block-grid-entry'],
	['single block', 'umb-block-single-entry'],
	['block in rich text', 'umb-rte-block'],
]) {
	test(`a ${kind}'s actions are behind one … button in its corner`, async ({ page }) => {
		await open(page, `section/content/workspace/document/edit/${BLOCKS}/invariant`);
		const entry = page.locator(tag).first();
		const more = entry.getByRole('button', { name: /^Actions for/ });
		await expect(more).toBeVisible();
		await expect(entry.locator('#actions')).toBeHidden();

		// In the block's top right corner, inside the block.
		const block = (await entry.boundingBox())!;
		const button = (await more.boundingBox())!;
		expect(button.x + button.width).toBeLessThanOrEqual(block.x + block.width);
		expect(button.x).toBeGreaterThan(block.x + block.width / 2);
		expect(button.y).toBeLessThan(block.y + block.height / 2);

		// The menu lists the block's own actions, whatever is registered.
		const labels = await actionLabels(entry);
		expect(labels.length).toBeGreaterThan(0);
		await more.click();
		const menu = entry.locator('#micro-block-menu');
		await expect(menu.locator('uui-menu-item')).toHaveText(labels);
		const sheet = (await menu.locator('.micro-menu').boundingBox())!;
		const tabBar = (await page.locator('umb-micro-tab-bar nav').boundingBox())!;
		expect(sheet.y + sheet.height).toBeLessThanOrEqual(tabBar.y);

		// An item runs the block's own action: Delete asks to confirm.
		await menu.locator('uui-menu-item', { hasText: /Delete/ }).click();
		await expect(menu).toBeHidden();
		const dialog = page.locator('umb-confirm-modal, uui-dialog').last();
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Cancel' }).click();
		await expect(page.locator(tag)).not.toHaveCount(0);
	});
}

test("tapping a rich text's text hides the tab bar for typing; tapping a block's … in it doesn't", async ({ page }) => {
	await open(page, `section/content/workspace/document/edit/${BLOCKS}/invariant`);
	const tabBar = page.locator('umb-micro-tab-bar');
	const block = page.locator('umb-rte-block').first();
	await block.getByRole('button', { name: /^Actions for/ }).tap();
	await expect(block.locator('#micro-block-menu .micro-menu')).toBeVisible();
	await expect(tabBar).toBeVisible();
	await page.keyboard.press('Escape');

	await page.locator('.ProseMirror p', { hasText: 'Before the blocks' }).tap();
	await expect(tabBar).toBeHidden();
});

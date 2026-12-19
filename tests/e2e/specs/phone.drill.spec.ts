import { test, expect } from '@playwright/test';
import { open, section } from './helpers.js';

const drill = (page: import('@playwright/test').Page) => section(page).locator('umb-micro-drill');

test('the expand chevron opens a tree item as a screen of its children', async ({ page }) => {
	await open(page, 'section/content');
	await section(page).locator('#caret-button').first().click();
	await expect(drill(page).locator('h2')).toHaveText('Home');
	await expect(drill(page).locator('li .name')).toContainText(['Features', 'About', 'Blog']);
	// Nothing was expanded in the tree underneath.
	await expect(page).toHaveURL(/section\/content$/);
});

test('drills two levels, opens an item, and back returns to the same level with it marked', async ({ page }) => {
	await open(page, 'section/settings');
	await section(page).locator('#caret-button').first().click(); // Document Types
	await expect(drill(page).locator('h2')).toHaveText('Document Types');

	await drill(page).locator('li', { hasText: 'Pages' }).locator('.drill').click();
	await expect(drill(page).locator('h2')).toHaveText('Pages');
	await expect(drill(page).locator('#up')).toContainText('Document Types');

	await drill(page).locator('li', { hasText: 'Article List' }).locator('.open').click();
	await expect(page).toHaveURL(/workspace\/document-type\/edit\//);
	await expect(section(page).locator('#editor')).toBeVisible();

	await expect(section(page).locator('#back')).toContainText('Pages');
	await section(page).locator('#back').click();
	await expect(drill(page).locator('h2')).toHaveText('Pages');
	await expect(drill(page).locator('li[data-active]')).toContainText('Article List');

	await drill(page).locator('#up').click();
	await expect(drill(page).locator('h2')).toHaveText('Document Types');
	await expect(drill(page).locator('li[data-came-from]')).toContainText('Pages');
	await drill(page).locator('#up').click();
	await expect(drill(page)).toHaveCount(0);
	await expect(section(page).locator('umb-section-sidebar')).toBeVisible();
});

test('the … actions open as a sheet above the tab bar, and run', async ({ page }) => {
	await open(page, 'section/content');
	await section(page).locator('#caret-button').first().click();
	await drill(page).locator('li', { hasText: 'About' }).locator('umb-entity-actions-table-column-view uui-button').first().click();
	const sheet = page.locator('umb-dropdown #dropdown-popover').filter({ visible: true });
	await expect(sheet).toBeVisible();
	const box = (await sheet.boundingBox())!;
	const tabBar = (await page.locator('umb-micro-tab-bar nav').boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	expect(box.y + box.height).toBeLessThanOrEqual(tabBar.y);

	await page.locator('umb-entity-action-list').filter({ visible: true }).getByText('Sort children').click();
	await expect(page.getByRole('heading', { name: 'Sort children' })).toBeVisible();
});

test('the chevron of a document with a collection opens its Collection view, which can filter', async ({ page }) => {
	await open(page, 'section/content');
	await section(page).locator('#caret-button').first().click();
	await drill(page).locator('li', { hasText: 'Blog' }).locator('.drill').click();
	await expect(page).toHaveURL(/workspace\/document\/edit\/[^/]+\/.*view\/collection/);
	await expect(section(page).locator('umb-collection-filter-field input')).toBeVisible();
});
